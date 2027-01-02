import { surahTitle } from "@/lib/format";
import { queryClient } from "@/lib/queryClient";
import { getJson } from "@/lib/api/http";
import { QURAN_COM, type Chapter } from "@/lib/api/quran";
import { loadChapters } from "@/lib/quran-local";
import { isDownloaded } from "@/lib/offline";
import { audioItemId, savedTimestamps } from "./downloads";
import i18n from "@/lib/i18n";
import { toast } from "@/components/ui/Toast";
import { usePlayer, type QueueItem } from "./store";
import { ayahFileUrl, CURATED, DEFAULT_RECITER, DEFAULT_WARSH, JOINED, MISTIMED, reciterName, SLOW_TIMINGS, surahFileUrl, WARSH, type Reciter } from "./reciters";
import { ayahIndexAt, followsAyah } from "./follow";
import { adjacentSurah, hasSurah, isWarsh } from "./choose";
import { fetchReadTimings, readKey, type ReadTiming } from "@/lib/api/mp3quran";
import { loadWarsh, warshAt, type WarshAyah } from "@/lib/warsh";
import { useSettings } from "@/features/settings/store";

/**
 * One <audio> element for the whole app. All UI state is derived from its events;
 * nothing sets "playing" optimistically. Only the current file and (per-ayah engine)
 * the next file are ever requested.
 */

interface Timestamp {
  verse_key: string;
  timestamp_from: number;
  timestamp_to: number;
  segments: number[][]; // [wordPosition, fromMs, toMs]
}

const audio = typeof Audio !== "undefined" ? new Audio() : (null as unknown as HTMLAudioElement);
const preloader = typeof Audio !== "undefined" ? new Audio() : (null as unknown as HTMLAudioElement);
if (audio) {
  audio.preload = "none";
  preloader.preload = "auto";
  preloader.muted = true;
}

let timestamps: Timestamp[] | null = null;
/** A recording of Warsh: its ayahs, one for each of `timestamps`, with their place in the Hafs count. */
let places: WarshAyah[] | null = null;
let pendingSeekMs: number | null = null;
let rafId = 0;
let sleepTimer: ReturnType<typeof setTimeout> | undefined;
let loadToken = 0;
/** A recording on its way: whether it is to play once it is here (Pause or Play pressed meanwhile). */
let coming: { play: boolean } | null = null;

/* The silence between two repeats counts as playing: Pause keeps it waiting, Play ends it. */
let gapTimer: ReturnType<typeof setTimeout> | undefined;
let gapJump: (() => void) | null = null;
function dropGap() {
  clearTimeout(gapTimer);
  const jump = gapJump;
  gapJump = null;
  return jump;
}
/** Run the jump back for a repeat, after the optional pause between repeats (silence, then go on). */
function afterGap(jump: () => void) {
  const gap = get().repeat.gap ?? 0;
  dropGap();
  if (!gap) return jump();
  gapJump = jump;
  audio.pause();
  gapTimer = setTimeout(() => dropGap()?.(), gap * 1000);
}

const get = usePlayer.getState;
const set = (p: Parameters<ReturnType<typeof usePlayer.getState>["set"]>[0]) => get().set(p);

export function getReciter(id: string): Reciter {
  return CURATED.find((r) => r.id === id) ?? WARSH.find((r) => r.id === id) ?? get().extraReciters[id] ?? CURATED[0];
}

const readsWarsh = (s: { riwaya: string }) => s.riwaya === "warsh";
const defaultId = (s = get(), warsh = readsWarsh(useSettings.getState())) => (warsh ? s.warshReciterId : s.reciterId);
/** The default reciter: one for each text, so what is heard is what is read. */
export function useDefaultReciterId() {
  const warsh = useSettings(readsWarsh);
  return usePlayer((s) => defaultId(s, warsh));
}

/** Id of the reciter whose audio is loaded; the default when nothing is. */
export const playingReciterId = (s = get()) => s.playingId ?? defaultId(s);

/**
 * The reciter that plays `surah` from the reader: the default, or (for a library recording that lacks this
 * surah) the house default, which has all 114.
 */
export function readingReciter(surah: number, s = get()): Reciter {
  const r = getReciter(defaultId(s));
  return hasSurah(r, surah) ? r : getReciter(isWarsh(r) ? DEFAULT_WARSH : DEFAULT_RECITER);
}

/** Bundled chapter list (offline). */
function chapters(): Promise<Chapter[]> {
  return loadChapters();
}

async function globalAyah(surah: number, ayah: number): Promise<number> {
  const ch = await chapters();
  let n = 0;
  for (let i = 0; i < surah - 1; i++) n += ch[i].verses_count;
  return n + ayah;
}

async function versesCount(surah: number) {
  return (await chapters())[surah - 1].verses_count;
}

type AudioFile = { audio_url: string; timestamps: Timestamp[] };

function fetchTimestamps(qdcId: number, surah: number) {
  return queryClient.fetchQuery({
    queryKey: ["recitation", qdcId, surah],
    staleTime: Infinity,
    queryFn: async () => {
      // Downloaded surahs carry their timings in IndexedDB, so highlighting works offline.
      const saved = await savedTimestamps<AudioFile>(qdcId, surah);
      if (saved) return saved;
      return getJson<{ audio_file: AudioFile }>(`${QURAN_COM}/chapter_recitations/${qdcId}/${surah}?segments=true`).then((d) => d.audio_file);
    },
  });
}

/** The timings brought to the length of the file played. */
const inTime = (all: Timestamp[], k?: number) =>
  !k ? all : all.map((x) => ({ ...x, timestamp_from: x.timestamp_from * k, timestamp_to: x.timestamp_to * k, segments: x.segments.map((s) => (s.length >= 3 ? [s[0], s[1] * k, s[2] * k] : s) as typeof s) }));

/** The ayahs of a Warsh recording: when each is recited, and which it is. Null when that can't be had: it plays all the same. */
async function fetchWarshTimings(read: number, surah: number) {
  try {
    const [times, text] = await Promise.all([
      queryClient.fetchQuery({
        queryKey: ["recitation", readKey(read), surah],
        staleTime: Infinity,
        queryFn: async () => (await savedTimestamps<ReadTiming[]>(readKey(read), surah)) ?? fetchReadTimings(read, surah),
      }),
      loadWarsh(),
    ]);
    const ayahs = text.surahs[surah - 1];
    if (times.length !== ayahs.length) return null;
    return { ayahs, timestamps: times.map((x): Timestamp => ({ verse_key: "", timestamp_from: x.start_time, timestamp_to: x.end_time, segments: [] })) };
  } catch {
    return null;
  }
}

/** Offline, only downloaded surahs can play. */
export function playableOffline(reciterId: string, surah: number) {
  return isDownloaded(audioItemId(reciterId, surah));
}

/* ---------------- Media Session ---------------- */

async function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const { surah } = get();
  const ayah = own();
  if (!surah) return;
  const ch = (await chapters())[surah - 1];
  const lang = i18n.language;
  const title = surahTitle(lang === "ar" ? ch.name_arabic : ch.name_simple, lang);
  navigator.mediaSession.metadata = new MediaMetadata({
    title: ayah ? `${title} (${ayah})` : title,
    artist: reciterName(getReciter(playingReciterId()), lang),
    album: i18n.t("site.name"),
    artwork: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  });
}

function setupMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const ms = navigator.mediaSession;
  const h = (a: MediaSessionAction, fn: MediaSessionActionHandler) => {
    try {
      ms.setActionHandler(a, fn);
    } catch {
      /* unsupported action */
    }
  };
  h("play", play);
  h("pause", pause);
  h("previoustrack", () => void prevAyah());
  h("nexttrack", () => void nextAyah());
  h("seekbackward", () => seek(audio.currentTime - 10));
  h("seekforward", () => seek(audio.currentTime + 10));
  h("seekto", (d) => d.seekTime != null && seek(d.seekTime));
  h("stop", () => stop());
}

/* ---------------- Event wiring: the only place status changes ---------------- */

if (audio) {
  audio.addEventListener("play", () => {
    set({ status: "playing" });
    startLoop();
  });
  audio.addEventListener("playing", () => set({ status: "playing" }));
  audio.addEventListener("pause", () => {
    // Quiet between two repeats, or closed.
    if (gapJump || !get().surah) return cancelAnimationFrame(rafId);
    set({ status: audio.ended ? get().status : "paused" });
    stopLoop();
  });
  audio.addEventListener("waiting", () => set({ status: "loading" }));
  audio.addEventListener("durationchange", () => set({ duration: isFinite(audio.duration) ? audio.duration : 0 }));
  audio.addEventListener("timeupdate", () => {
    set({ position: audio.currentTime });
    keepPlace();
    // With the screen off there are no frames to follow the ayahs with.
    if (document.hidden) trackSegments();
  });
  audio.addEventListener("loadedmetadata", () => {
    if (pendingSeekMs != null) {
      audio.currentTime = pendingSeekMs / 1000;
      pendingSeekMs = null;
    }
  });
  audio.addEventListener("ended", () => void onEnded());
  audio.addEventListener("error", () => {
    if (!audio.src) return;
    failedOffline = !navigator.onLine;
    set({ status: "error" });
    toast(i18n.t("player.loadError"));
  });
  // The connection came back while a recording was stuck loading, or had failed because the connection was down:
  // load it again from the same ayah instead of waiting forever or staying silent.
  addEventListener("online", () => {
    const s = get();
    const stuck = audio.readyState < 3 && (s.status === "loading" || (s.status === "playing" && !audio.paused));
    const retry = stuck || (s.status === "error" && failedOffline);
    failedOffline = false;
    if (retry) playAgain();
  });
  setupMediaSession();
}

/** Remembers where the listener is: at each ayah, or every ten seconds of a recording that has no timings. */
function keepPlace() {
  const s = get();
  if (!s.surah || pendingSeekMs != null || !audio.currentTime) return;
  const reciterId = playingReciterId(s);
  const seconds = s.ayah ? 0 : Math.floor(audio.currentTime / 10) * 10;
  const was = s.stopped;
  if (was && was.surah === s.surah && was.reciterId === reciterId && was.ayah === s.ayah && was.warshAyah === s.warshAyah && was.seconds === seconds) return;
  set({ stopped: { surah: s.surah, reciterId, ayah: s.ayah, warshAyah: s.warshAyah, seconds, continuous: s.continuous } });
}

/** Loads what is on the player again, from the same place. */
function playAgain() {
  const s = get();
  if (!s.surah) return;
  const reciterId = playingReciterId(s);
  const kept = s.stopped?.surah === s.surah && s.stopped.reciterId === reciterId ? s.stopped.seconds : 0;
  void playSurah(s.surah, s.ayah ?? 1, { warshAyah: s.warshAyah, reciterId, continuous: s.continuous, seconds: s.ayah ? undefined : s.position || kept });
}

/** Carries on from where the listener stopped, with the same reciter. */
export function playStopped() {
  const p = get().stopped;
  if (p) void playSurah(p.surah, p.ayah ?? 1, { reciterId: p.reciterId, warshAyah: p.warshAyah, continuous: p.continuous, seconds: p.seconds });
}

/* ---------------- Ayah/word tracking + repeat for timed recordings ---------------- */

/** The ayah playing, in the recording's own numbers. */
const own = (s = get()) => s.warshAyah ?? s.ayah;
/** What the state says for the ayah at `i` in `timestamps`. */
const at = (i: number) => (places ? { ayah: places[i].from, warshAyah: places[i].ayah } : { ayah: i + 1, warshAyah: null });

/** The repeat in force: a range of another surah waits for that one to be played. */
const repeating = () => {
  const { repeat, surah } = get();
  return repeat.mode === "range" && repeat.surah && repeat.surah !== surah ? { ...repeat, mode: "off" as const } : repeat;
};

/** The last load failed while offline (so coming back online should retry it). */
let failedOffline = false;

function startLoop() {
  cancelAnimationFrame(rafId);
  const tick = () => {
    trackSegments();
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}
function stopLoop() {
  cancelAnimationFrame(rafId);
  trackSegments();
}

function trackSegments() {
  if (!timestamps || gapJump) return;
  // Until the seek to the chosen ayah lands, currentTime is 0 and would read as ayah 1.
  if (pendingSeekMs != null || audio.readyState < 1) return;
  const ms = audio.currentTime * 1000;
  const { repeatLeft } = get();
  const repeat = repeating();
  const curAyah = own();

  // Repeat handling happens at the boundary of the target ayah/range.
  if (repeat.mode !== "off" && repeatLeft > 1) {
    const endAyah = repeat.mode === "ayah" ? curAyah ?? repeat.from : repeat.to;
    const startAyah = repeat.mode === "ayah" ? curAyah ?? repeat.from : repeat.from;
    const end = timestamps[endAyah - 1];
    if (end && ms >= end.timestamp_to - 40 && curAyah === endAyah) {
      set({ repeatLeft: repeatLeft - 1 });
      const from = timestamps[startAyah - 1].timestamp_from / 1000;
      if (!(get().repeat.gap ?? 0)) {
        audio.currentTime = from;
        return;
      }
      afterGap(() => {
        audio.currentTime = from;
        void audio.play();
      });
      return;
    }
  }

  const idx = ayahIndexAt(timestamps, ms);
  const t = timestamps[idx];
  if (!t) return; // a recording without timings: nothing to follow
  // A silence of half a minute and more between two ayahs (28 times in Al-Husary's Warsh) is a fault of the recording.
  const next = timestamps[idx + 1];
  if (next && !audio.paused && ms > t.timestamp_to + 2000 && next.timestamp_from - t.timestamp_to > 15_000 && next.timestamp_from - ms > 1500) {
    audio.currentTime = (next.timestamp_from - 700) / 1000;
    return;
  }
  const seg = t.segments.find((s) => s.length >= 3 && ms >= s[1] && ms < s[2]);
  const word = seg ? seg[0] : null;
  const s = get();
  if (own(s) !== idx + 1) {
    // Leaving a repeated range/ayah resets its counter for the next pass.
    const resetRepeat =
      repeat.mode === "ayah" ? { repeatLeft: repeat.times } : {};
    set({ ...at(idx), word, ...resetRepeat });
    void updateMediaSession();
  } else if (s.word !== word) set({ word });
}

/* ---------------- Loading ---------------- */

/**
 * Load a surah and (by default) play it. Without `reciterId` it plays with the default reciter, the one the reader
 * uses, falling back to a complete recording when the default lacks this surah. With `reciterId` (Listen, the
 * queue, continuing) it plays exactly that reciter and never changes the default.
 * A surah that cannot play (offline and not downloaded, or not recorded) only shows a message: whatever is
 * playing keeps playing.
 */
export async function playSurah(
  surah: number,
  fromAyah = 1,
  /** `warshAyah`: which ayah of Warsh, where `fromAyah` (always a Hafs number) stands for two. */
  opts: { reciterId?: string; autoplay?: boolean; continuous?: boolean; warshAyah?: number | null; /** For a recording without timings. */ seconds?: number } = {},
) {
  // A place in Warsh can be within an ayah of Hafs (255.1).
  const place = fromAyah;
  fromAyah = Math.floor(fromAyah);
  const requested = opts.reciterId ? getReciter(opts.reciterId) : null;
  const reciter = requested ?? readingReciter(surah);
  const reciterId = opts.reciterId ?? reciter.id;
  if (!hasSurah(reciter, surah)) {
    toast(i18n.t("player.missingSurah"));
    return;
  }
  if (!navigator.onLine && !playableOffline(reciterId, surah)) {
    toast(i18n.t("player.needsInternet"));
    return;
  }
  if (!requested) {
    const preferred = getReciter(defaultId());
    if (preferred.id !== reciter.id) {
      const lang = i18n.language;
      toast(i18n.t("player.missingSurahFallback", { reciter: reciterName(preferred, lang), fallback: reciterName(reciter, lang) }));
    }
  }
  // One file per surah: it can only start at the beginning.
  const follows = followsAyah(reciter) && !MISTIMED[reciter.id]?.includes(surah);
  if (!follows && fromAyah > 1) toast(i18n.t("player.fromStartOnly"));

  const token = ++loadToken;
  dropGap();
  // What was playing ends here, not when the next one has arrived: it would go on under the other's name.
  if (audio.src) {
    audio.removeAttribute("src");
    audio.load();
  }
  const mine = (coming = { play: opts.autoplay !== false });
  // A range is of the surah it was chosen in.
  if (get().repeat.surah && get().repeat.surah !== surah) leaveRange();
  const { repeat } = get();
  set({
    surah,
    ayah: follows ? fromAyah : null,
    warshAyah: null,
    word: null,
    playingId: reciterId,
    continuous: opts.continuous ?? false,
    status: mine.play ? "loading" : "paused",
    position: 0,
    duration: 0,
    repeatLeft: repeat.mode === "off" ? 0 : repeat.times,
  });
  timestamps = null;
  places = null;
  pendingSeekMs = null;
  preloader.removeAttribute("src");

  try {
    let src: string;
    if (reciter.engine === "segments") {
      const file = await fetchTimestamps(reciter.qdcId, surah);
      if (token !== loadToken) return;
      src = file.audio_url;
      if (follows) {
        timestamps = inTime(file.timestamps, SLOW_TIMINGS[reciter.id]?.[surah]);
        pendingSeekMs = fromAyah > 1 ? timestamps[fromAyah - 1]?.timestamp_from ?? 0 : null;
      } else if (opts.seconds) pendingSeekMs = opts.seconds * 1000;
    } else if (reciter.engine === "ayah") {
      src = ayahFileUrl(reciter, surah, fromAyah, await globalAyah(surah, fromAyah));
      if (token !== loadToken) return;
    } else {
      src = surahFileUrl(reciter, surah);
      const timed = reciter.engine === "surah" && reciter.read && follows ? await fetchWarshTimings(reciter.read, surah) : null;
      if (token !== loadToken) return;
      if (timed) {
        timestamps = timed.timestamps;
        places = timed.ayahs;
        const i = (opts.warshAyah ?? warshAt(places, place).ayah) - 1;
        set(at(i));
        pendingSeekMs = i > 0 ? timestamps[i].timestamp_from : null;
      } else if (follows) set({ ayah: null });
      if (!timed && opts.seconds) pendingSeekMs = opts.seconds * 1000;
    }
    audio.src = src;
    audio.preload = "auto";
    audio.playbackRate = get().speed;
    audio.volume = get().volume;
    void updateMediaSession();
    coming = null;
    if (mine.play) await audio.play();
    if (reciter.engine === "ayah") void preloadNextAyah();
  } catch (e) {
    if ((e as Error).name === "AbortError" || token !== loadToken) return;
    coming = null;
    failedOffline = !navigator.onLine;
    set({ status: "error" });
    toast(i18n.t("player.loadError"));
  }
}

async function preloadNextAyah() {
  const { surah, ayah } = get();
  const r = getReciter(playingReciterId());
  if (r.engine !== "ayah" || !surah || !ayah) return;
  if (ayah >= (await versesCount(surah))) return;
  preloader.src = ayahFileUrl(r, surah, ayah + 1, await globalAyah(surah, ayah + 1));
}

async function playAyahFile(ayah: number) {
  const { surah } = get();
  const r = getReciter(playingReciterId());
  if (!surah || r.engine !== "ayah") return;
  const token = ++loadToken;
  const mine = (coming = { play: true });
  set({ ayah, word: null });
  const src = ayahFileUrl(r, surah, ayah, await globalAyah(surah, ayah));
  if (token !== loadToken) return;
  coming = null;
  audio.src = src;
  audio.playbackRate = get().speed;
  void updateMediaSession();
  if (mine.play) await audio.play().catch(() => {});
  void preloadNextAyah();
}

async function onEnded() {
  const { surah, ayah, repeatLeft } = get();
  const repeat = repeating();
  const r = getReciter(playingReciterId());
  if (!surah) return;

  if (r.engine === "ayah" && ayah) {
    if (repeat.mode === "ayah" && repeatLeft > 1) {
      set({ repeatLeft: repeatLeft - 1 });
      return afterGap(() => void playAyahFile(ayah));
    }
    const heard = ayah + (JOINED[r.id]?.includes(`${surah}:${ayah}`) ? 1 : 0);
    if (repeat.mode === "range" && ayah <= repeat.to && heard >= repeat.to && repeatLeft > 1) {
      set({ repeatLeft: repeatLeft - 1 });
      return afterGap(() => void playAyahFile(repeat.from));
    }
    if (repeat.mode === "ayah") set({ repeatLeft: repeat.times });
    const next = heard + 1;
    if (next <= (await versesCount(surah))) return void playAyahFile(next);
  }
  // The last ayah of a timed recording: its file may end a little before the time written for it.
  const last = own();
  const start = repeat.mode === "ayah" ? last : repeat.mode === "range" && last === repeat.to ? repeat.from : null;
  if (start && repeatLeft > 1 && timestamps?.[start - 1]) {
    set({ repeatLeft: repeatLeft - 1 });
    const from = timestamps[start - 1].timestamp_from / 1000;
    return afterGap(() => {
      audio.currentTime = from;
      void audio.play();
    });
  }
  await onSurahEnd();
}

/** A range is of one surah: going on to another ends it. */
function leaveRange() {
  if (get().repeat.mode === "range") set({ repeat: { ...get().repeat, mode: "off" }, repeatLeft: 0 });
}

async function onSurahEnd() {
  leaveRange();
  const s = get();
  // Offline: don't drop the player into a surah that isn't downloaded; stay on the finished one.
  const canPlay = (reciterId: string, surah: number) => navigator.onLine || playableOffline(reciterId, surah);
  if (s.sleep.mode === "surah") {
    set({ status: "paused", sleep: { mode: "off" } });
    return;
  }
  const [next, ...rest] = s.queue;
  if (next && canPlay(next.reciterId, next.surah)) {
    set({ queue: rest });
    return void playSurah(next.surah, 1, { reciterId: next.reciterId, continuous: s.continuous });
  }
  if ((s.autoContinue || s.continuous) && s.surah) {
    // Go on with the same recording, skipping surahs it does not have.
    const id = playingReciterId(s);
    const n = adjacentSurah(getReciter(id), s.surah, 1);
    if (n && canPlay(id, n)) return void playSurah(n, 1, { reciterId: id, continuous: s.continuous });
    if (n) toast(i18n.t("player.needsInternet"));
  }
  set({ status: "paused", stopped: null });
}

/* ---------------- Controls ---------------- */

export function toggle() {
  const { status } = get();
  // A load that failed: the element does not know it is not playing.
  if (!coming && status === "error") return play();
  if (coming ? coming.play : gapJump ? status === "playing" : !audio.paused) pause();
  else play();
}

export function play() {
  if (coming) {
    coming.play = true;
    return set({ status: "loading" });
  }
  const jump = dropGap();
  if (jump) return jump();
  // Nothing loaded, or the last load failed (offline, host down): Play loads it again from the same ayah rather
  // than retrying a broken source.
  if (!audio.src || audio.error || get().status === "error") {
    return playAgain();
  }
  void audio.play().catch(() => {});
}

export function pause() {
  if (coming) coming.play = false;
  // Between two repeats: Play goes on with the next one.
  else if (gapJump) clearTimeout(gapTimer);
  else return audio.pause();
  set({ status: "paused" });
}

export function seek(seconds: number) {
  if (!audio.src) return;
  if (dropGap()) void audio.play().catch(() => {});
  const to = Math.max(0, Math.min(seconds, audio.duration || seconds));
  // The ayah there, now: the one left behind has not ended, and is not to be repeated.
  if (timestamps && pendingSeekMs == null) {
    const i = ayahIndexAt(timestamps, to * 1000);
    if (timestamps[i] && own() !== i + 1) set({ ...at(i), word: null, ...(get().repeat.mode === "ayah" ? { repeatLeft: get().repeat.times } : {}) });
  }
  audio.currentTime = to;
  // At once: without a connection nothing plays, and this is where to go on from.
  set({ position: to });
}

/** `ayah`: in the recording's own numbers. */
export async function goToAyah(ayah: number) {
  const { surah } = get();
  if (!surah) return;
  const r = getReciter(playingReciterId());
  const count = timestamps?.length ?? (await versesCount(surah));
  if (ayah < 1 || ayah > count) return;
  dropGap();
  const { repeat } = get();
  if (repeat.mode === "ayah") set({ repeatLeft: repeat.times });
  if (timestamps) {
    audio.currentTime = timestamps[ayah - 1].timestamp_from / 1000;
    set(at(ayah - 1));
    void updateMediaSession();
    if (audio.paused) void audio.play();
  } else if (r.engine === "ayah") void playAyahFile(ayah);
}

export async function nextAyah() {
  const { surah } = get();
  const ayah = own();
  if (!surah) return;
  // Nothing to follow (no timings): the surah after, or before.
  if (!ayah) return nextSurah();
  if (ayah >= (timestamps?.length ?? (await versesCount(surah)))) return nextSurah();
  return goToAyah(ayah + 1);
}

export async function prevAyah() {
  const ayah = own();
  if (!ayah) return prevSurah();
  return goToAyah(Math.max(1, ayah - 1));
}

/** Next / previous surah with the same recording, skipping surahs it does not have. */
function stepSurah(dir: 1 | -1) {
  const s = get();
  if (!s.surah) return;
  const id = playingReciterId(s);
  const n = adjacentSurah(getReciter(id), s.surah, dir);
  if (!n) return;
  leaveRange();
  void playSurah(n, 1, { reciterId: id, continuous: s.continuous });
}

export const nextSurah = () => stepSurah(1);
export const prevSurah = () => stepSurah(-1);

export function setSpeed(speed: number) {
  set({ speed });
  audio.playbackRate = speed;
}

export function setVolume(volume: number) {
  set({ volume });
  audio.volume = volume;
}

/** In the full player: whether `r` has no recording of the surah playing there, so that choosing it would change nothing heard. */
export const lacksPlaying = (r: Reciter, s = get()) => s.expanded && !!s.surah && s.status !== "idle" && !hasSurah(r, s.surah);

/**
 * Make `id` the default reciter. What is loaded switches to it when it was playing the default, or when the
 * choice is made from the full player ("Change reciter"); a recording opened from Listen keeps playing otherwise.
 */
export function setReciter(id: string, reciter?: Reciter) {
  const s = get();
  if (reciter?.engine === "surah") set({ extraReciters: { ...s.extraReciters, [id]: reciter } });
  const followsDefault = playingReciterId(s) === defaultId(s);
  // A recording of Warsh is the default for its own text, whichever is on screen.
  const next = getReciter(id);
  set(isWarsh(next) ? { warshReciterId: id } : { reciterId: id });
  if (!s.surah || s.status === "idle" || playingReciterId(s) === id || !(followsDefault || s.expanded)) return;
  // The new reciter lacks this surah: keep the current one rather than stop.
  if (!hasSurah(next, s.surah)) return toast(i18n.t("player.missingSurah"));
  void playSurah(s.surah, followsAyah(next) ? (s.ayah ?? 1) : 1, { warshAyah: isWarsh(next) ? s.warshAyah : null, reciterId: id, autoplay: coming ? coming.play : s.status === "playing" || s.status === "loading", continuous: s.continuous });
}

/** A range is one of `surah`, which may not be the one playing (chosen in the reader's memorization sheet). */
export function setRepeat(repeat: ReturnType<typeof get>["repeat"]) {
  set({ repeat, repeatLeft: repeat.mode === "off" ? 0 : repeat.times });
  if (repeat.mode === "off") dropGap()?.();
  if (repeat.mode === "range" && (!repeat.surah || repeat.surah === get().surah)) {
    const ayah = own();
    if (ayah && (ayah < repeat.from || ayah > repeat.to)) void goToAyah(repeat.from);
  }
}

export function setSleep(mode: "off" | "surah" | number) {
  clearTimeout(sleepTimer);
  if (mode === "off" || mode === "surah") return set({ sleep: { mode } });
  const until = Date.now() + mode * 60_000;
  set({ sleep: { mode: "time", until, minutes: mode } });
  sleepTimer = setTimeout(() => {
    pause();
    set({ sleep: { mode: "off" } });
  }, mode * 60_000);
}

/** With nothing on the player, the first of the queue plays at once. */
export function enqueue(item: QueueItem) {
  if (!get().surah) return void playSurah(item.surah, 1, { reciterId: item.reciterId });
  set({ queue: [...get().queue, item] });
  toast(i18n.t("player.queued"));
}

export function stop() {
  loadToken++;
  dropGap();
  coming = null;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  preloader.removeAttribute("src");
  timestamps = null;
  places = null;
  clearTimeout(sleepTimer);
  set({ status: "idle", surah: null, ayah: null, warshAyah: null, word: null, playingId: null, continuous: false, position: 0, duration: 0, expanded: false, sleep: { mode: "off" } });
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
}
