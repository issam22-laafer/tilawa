import { create } from "zustand";
import { RECITE_CACHE, RECITE_CODE_CACHE } from "@/config/recite";
import { useSettings } from "@/features/settings/store";
import { usePlayer } from "@/features/player/store";
import { pause } from "@/features/player/engine";
import { ALL, useMemoReveal } from "@/features/quran/reader/memo";
import { haptic } from "@/lib/haptics";
import { requestPersistence } from "@/lib/offline";
import { loadSurah } from "@/lib/quran-local";
import { startRecitation } from "./recitation";
import { START, marksOf, step, type Place, type Progress, type Range } from "./logic";
import type { Tilawa } from "./engine";

export type ReciteError = "denied" | "noMic" | "offline" | "load" | "stopped";
interface ReciteState extends Progress {
  /**
   * intro: what it does and what it downloads, before the first time · download · ready: downloaded, waiting for a tap
   * (iPhones open the microphone only from one) · loading · listening · finishing: the last words are being checked · done · error
   */
  status: "off" | "intro" | "download" | "ready" | "loading" | "listening" | "finishing" | "done" | "error";
  /** What is recited; null until it is known, when the reader starts from anywhere. */
  range: Range | null;
  /** The page to open: the surah and ayah that were recognised (ReciteBar goes there). */
  goTo: string | null;
  /** Number of words in the last ayah: reaching it ends the recitation. */
  lastWord: number;
  /** Of the download, 0–1. */
  fraction: number;
  /** Listening, but nothing is heard. */
  quiet: boolean;
  error: ReciteError | null;
  /** The models are on this device; null until it is known. */
  saved: boolean | null;
  /** Asked for while reading Warsh: waits for the reader to know that Hafs takes its place meanwhile (AskHafs). */
  asked: { range: Range; lastWord: number } | null;
}
const IDLE = { ...START, status: "off" as const, range: null, goTo: null, lastWord: 0, fraction: 0, quiet: false, error: null };
export const useRecite = create<ReciteState>()(() => ({ ...IDLE, saved: null, asked: null }));
const { getState: get, setState: set } = useRecite;

export const isReciting = (s: ReciteState) => s.status === "listening" || s.status === "finishing";
/** The word being recited in this ayah, -1 when it is another ayah's turn. */
export const useRecitedWord = (surah: number, ayah: number) =>
  useRecite((s) => (isReciting(s) && s.range?.surah === surah && s.cursor?.ayah === ayah ? s.cursor.word : -1));
/** The marks of an ayah's mistakes (logic.ts, markClass): a string, so only the ayah that changes is drawn again. */
export const useMistakeWords = (surah: number, ayah: number) =>
  useRecite((s) => (s.range?.surah === surah && s.mistakes.length ? marksOf(s.mistakes, ayah) : ""));

// ——— The models ———

/** Are they still here? The browser may have cleared them. */
export async function checkSaved() {
  try {
    const kept = (await caches.has(RECITE_CACHE)) ? (await (await caches.open(RECITE_CACHE)).keys()).length : 0;
    set({ saved: kept >= 3 });
    // After an update of the site its code may be new: kept now, while there is internet.
    if (kept >= 3 && navigator.onLine) setTimeout(() => void keepForOffline(), 3000);
  } catch {
    set({ saved: false });
  }
}
const keepForOffline = () =>
  import("./engine").then((e) => (get().saved ? e.keepCode(RECITE_CODE_CACHE) : undefined)).catch(() => {});
export async function removeModels() {
  cancel();
  const old = tilawa;
  tilawa = undefined;
  await old?.dispose();
  await Promise.all([caches.delete(RECITE_CACHE), caches.delete(RECITE_CODE_CACHE)]);
  set({ saved: false });
}

let tilawa: Tilawa | undefined;
/** Goes up with every start and stop: what an older one still waits for is then dropped. */
let turn = 0;
let loading: AbortController | undefined;

async function load() {
  if (tilawa) return tilawa;
  loading?.abort();
  const mine = (loading = new AbortController());
  const { loadTilawa } = await import("./engine");
  tilawa = await loadTilawa(RECITE_CACHE, (fraction) => loading === mine && set({ fraction }), mine.signal);
  set({ saved: true });
  void keepForOffline();
  void requestPersistence();
  return tilawa;
}
const failed = (e: unknown): ReciteError => {
  const reason = (e as { reason?: string }).reason;
  if (reason === "denied") return "denied";
  if (reason) return "noMic";
  if (!navigator.onLine) return "offline";
  console.error("recite", e);
  return "load";
};

/** From the introduction: everything it needs, then a tap to begin. */
export async function download() {
  const now = ++turn;
  set({ status: "download", fraction: 0, error: null });
  try {
    await load();
    if (now === turn) set({ status: "ready" });
  } catch (e) {
    if (now === turn) set({ status: "error", error: failed(e) });
  }
}

// ——— A recitation ———

type Mic = { context: AudioContext; stream: Promise<MediaStream>; release: () => void };
/** Safari opens the microphone only within the tap itself, before anything is awaited. (Tilawa's own does the same, but isn't loaded yet.) */
function openMicrophone(): Mic {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("no microphone"), { reason: "unavailable" });
  const context = new AudioContext();
  void context.resume().catch(() => {});
  const stream = navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  stream.catch(() => {});
  return {
    context,
    stream,
    release() {
      void stream.then((s) => s.getTracks().forEach((t) => t.stop())).catch(() => {});
      if (context.state !== "closed") void context.close().catch(() => {});
    },
  };
}

/** How loud the microphone is, 0–1, for the bar's meter: outside the store, it changes fifty times a second. */
export const level = { value: 0 };
let heardAt = 0;
function onLevel(db: number) {
  level.value = Math.max(0, Math.min(1, (db + 60) / 45));
  const now = performance.now();
  if (db > -52) heardAt = now;
  const quiet = now - heardAt > 6000;
  if (quiet !== get().quiet) set({ quiet });
}

let stopListening: (() => Promise<unknown>) | undefined;
let release: (() => void) | undefined;
let ending: ReturnType<typeof setTimeout> | undefined;

/**
 * Opens tasmee': the introduction the first time, else it listens at once. Call it from a tap. Without ayahs, whatever
 * is recited is recognised and its surah opens. Ayahs are numbered as in Hafs.
 */
export function open(range: Range | null = null, lastWord = 0) {
  // The models know the text of Hafs. A reader of Warsh is told, once, before the page changes to it.
  if (range && useSettings.getState().riwaya === "warsh" && !localStorage.getItem(TOLD)) return set({ asked: { range, lastWord } });
  start(range, lastWord);
}
/** Not told how many words the last ayah has: looked up, and until then nothing ends the recitation. */
function findLastWord(range: Range) {
  void loadSurah(range.surah).then(
    (verses) => get().range === range && set({ lastWord: verses[range.to - 1]?.words.filter((w) => w.char_type_name === "word").length ?? Infinity }),
    () => {},
  );
}
/** What the reader of Warsh answered. */
export function answer(yes: boolean, later = (run: () => void) => run()) {
  const { asked } = get();
  set({ asked: null });
  if (!yes || !asked) return;
  localStorage.setItem(TOLD, "1");
  later(() => start(asked.range, asked.lastWord));
}
const TOLD = "rahiquna-recite-hafs";

function start(range: Range | null, lastWord: number) {
  cancel();
  set({ ...IDLE, range, lastWord: lastWord || Infinity });
  if (range && !lastWord) findLastWord(range);
  if (get().saved || tilawa) void begin();
  else set({ status: "intro" });
}

/** Call it from a tap. */
export async function begin() {
  const { range } = get();
  shut();
  const now = ++turn;
  pause();
  set({ ...START, status: "loading", fraction: 0, quiet: false, error: null });
  // In memorization mode the ayahs start hidden, and each word shows once it is said.
  if (useSettings.getState().hideText) useMemoReveal.getState().reset();
  let mic: Mic | undefined;
  try {
    mic = openMicrophone();
    release = mic.release;
    // A refusal is said now rather than after the loading.
    await mic.stream.catch((e: Error) => {
      throw Object.assign(e, { reason: e.name === "NotAllowedError" || e.name === "SecurityError" ? "denied" : "unavailable" });
    });
    const engine = await load();
    if (now !== turn) return mic.release();
    const recitation = startRecitation(engine, range, useSettings.getState().reciteSounds, {
      event(e) {
        const { range } = get();
        if (now === turn && range) follow(step(get(), e, range));
      },
      found: (place) => found(place, now),
    });
    release = () => {
      recitation.dispose();
      mic?.release();
    };
    heardAt = performance.now();
    const live = await engine.listen(recitation.session, {
      prepared: mic,
      onLevel,
      onError: () => now === turn && isReciting(get()) && (shut(), set({ status: "error", error: "stopped" })),
    });
    stopListening = () => live.stop();
    if (now !== turn) return;
    set({ status: "listening" });
  } catch (e) {
    mic?.release();
    if (now === turn) set({ status: "error", error: failed(e) });
  }
}

/** What is recited was recognised: its page opens there, and it is checked from there to the end of the surah. */
async function found({ surah, ayah }: Place, now: number): Promise<Range> {
  const verses = await loadSurah(surah);
  const range = { surah, from: ayah, to: verses.length };
  if (now !== turn) return range;
  const was = get();
  const same = was.range?.surah === surah && was.ayahs.length > 0;
  set({
    range,
    lastWord: verses[verses.length - 1].words.filter((w) => w.char_type_name === "word").length,
    goTo: `/surah/${surah}/${ayah}`,
    // Within the same surah, what was already recited and marked stays.
    ...(same ? { pending: [] } : START),
  });
  haptic("light");
  return range;
}

function follow(next: Progress) {
  const was = get();
  const { cursor, ayahs, moves, mistakes, pending } = next;
  if (next === (was as Progress)) return;
  set({ place: next.place, cursor, ayahs, moves, mistakes, pending });
  if (mistakes.length > was.mistakes.length) {
    haptic(mistakes.at(-1)!.kind === "sound" ? "light" : "warning");
    // The mistake is shown even where the text is hidden.
    if (was.range && useSettings.getState().hideText)
      for (const m of mistakes.slice(was.mistakes.length))
        for (let a = m.ayah; a <= (m.to ?? m.ayah); a++) useMemoReveal.getState().reveal(`${was.range.surah}:${a}`, m.to ? ALL : m.word);
  }
  // Another ayah was thought to be recited at first: hidden again.
  const not = was.ayahs.filter((a) => !ayahs.includes(a)).map((a) => `${was.range?.surah}:${a}`);
  if (not.length) useMemoReveal.setState((s) => ({ shown: Object.fromEntries(Object.entries(s.shown).filter(([k]) => !not.includes(k))) }));
  if (cursor === was.cursor || !cursor || !was.range) return;
  if (useSettings.getState().hideText) {
    const { reveal } = useMemoReveal.getState();
    // On to another ayah: the one before shows whole.
    if (was.cursor && was.cursor.ayah !== cursor.ayah) reveal(`${was.range.surah}:${was.cursor.ayah}`, ALL);
    reveal(`${was.range.surah}:${cursor.ayah}`, cursor.word);
  }
  // The last word: a moment to finish saying it, or to go back over it.
  clearTimeout(ending);
  if (cursor.ayah === was.range.to && cursor.word >= was.lastWord) ending = setTimeout(() => void finish(), 2500);
}

/** Ends it and gives the result: the last words are checked first. */
export async function finish() {
  if (get().status !== "listening") return;
  const now = turn;
  clearTimeout(ending);
  set({ status: "finishing", quiet: false });
  const done = stopListening;
  stopListening = undefined;
  try {
    await done?.();
  } catch {
    // What was heard until now is still a result.
  }
  if (now !== turn) return;
  const { range, cursor } = get();
  if (range && cursor && cursor.ayah === range.to && cursor.word >= get().lastWord && useSettings.getState().hideText) useMemoReveal.getState().reveal(`${range.surah}:${cursor.ayah}`, ALL);
  shut();
  set({ status: "done" });
}

/** The microphone off, whatever was going on. */
function shut() {
  clearTimeout(ending);
  release?.();
  release = stopListening = undefined;
  level.value = 0;
}
/** Closes it, with its marks. A download that is going on stops. */
export function cancel() {
  turn++;
  if (!tilawa) loading?.abort();
  shut();
  if (get().status !== "off") set(IDLE);
}

// The reciter's voice would be taken for the reader's.
usePlayer.subscribe((p, was) => {
  if (p.status === "playing" && was.status !== "playing" && isReciting(get())) void finish();
});
