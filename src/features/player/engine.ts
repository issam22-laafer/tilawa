import { queryClient } from "@/lib/queryClient";
import { getJson } from "@/lib/api/http";
import { QURAN_COM, type Chapter } from "@/lib/api/quran";
import { loadChapters } from "@/lib/quran-local";
import { isDownloaded } from "@/lib/offline";
import { audioItemId, savedTimestamps } from "./downloads";
import i18n from "@/lib/i18n";
import { toast } from "@/components/ui/Toast";
import { usePlayer, type QueueItem } from "./store";
import { ayahFileUrl, CURATED, reciterName, surahFileUrl, type Reciter } from "./reciters";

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
let pendingSeekMs: number | null = null;
let rafId = 0;
let sleepTimer: ReturnType<typeof setTimeout> | undefined;
let loadToken = 0;
let gapTimer: ReturnType<typeof setTimeout> | undefined;

/** Run the jump back for a repeat, after the optional pause between repeats (silence, then go on). */
function afterGap(jump: () => void) {
  const gap = get().repeat.gap ?? 0;
  clearTimeout(gapTimer);
  if (!gap) return jump();
  audio.pause();
  gapTimer = setTimeout(jump, gap * 1000);
}

const get = usePlayer.getState;
const set = (p: Parameters<ReturnType<typeof usePlayer.getState>["set"]>[0]) => get().set(p);

export function getReciter(id: string): Reciter {
  return CURATED.find((r) => r.id === id) ?? get().extraReciters[id] ?? CURATED[0];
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

/** Offline, only downloaded surahs can play. */
export function playableOffline(reciterId: string, surah: number) {
  return isDownloaded(audioItemId(reciterId, surah));
}

/* ---------------- Media Session ---------------- */

async function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const { surah, ayah, reciterId } = get();
  if (!surah) return;
  const ch = (await chapters())[surah - 1];
  const lang = i18n.language;
  const title = lang === "ar" ? `سورة ${ch.name_arabic}` : `Surah ${ch.name_simple}`;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: ayah ? `${title} · ${ayah}` : title,
    artist: reciterName(getReciter(reciterId), lang),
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
  h("play", () => void audio.play());
  h("pause", () => audio.pause());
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
    set({ status: audio.ended ? get().status : "paused" });
    stopLoop();
  });
  audio.addEventListener("waiting", () => set({ status: "loading" }));
  audio.addEventListener("durationchange", () => set({ duration: isFinite(audio.duration) ? audio.duration : 0 }));
  audio.addEventListener("timeupdate", () => set({ position: audio.currentTime }));
  audio.addEventListener("loadedmetadata", () => {
    if (pendingSeekMs != null) {
      audio.currentTime = pendingSeekMs / 1000;
      pendingSeekMs = null;
    }
  });
  audio.addEventListener("ended", () => void onEnded());
  audio.addEventListener("error", () => {
    if (!audio.src) return;
    set({ status: "error" });
    toast(i18n.t("player.loadError"));
  });
  setupMediaSession();
}

/* ---------------- Ayah/word tracking + repeat for the segments engine ---------------- */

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
  if (!timestamps || getReciter(get().reciterId).engine !== "segments") return;
  // Until the seek to the chosen ayah lands, currentTime is 0 and would read as ayah 1.
  if (pendingSeekMs != null || audio.readyState < 1) return;
  const ms = audio.currentTime * 1000;
  const { repeat, repeatLeft, ayah: curAyah } = get();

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

  let idx = timestamps.findIndex((t) => ms >= t.timestamp_from && ms < t.timestamp_to);
  if (idx < 0) idx = ms < timestamps[0].timestamp_from ? 0 : timestamps.length - 1;
  const t = timestamps[idx];
  const ayah = idx + 1;
  const seg = t.segments.find((s) => s.length >= 3 && ms >= s[1] && ms < s[2]);
  const word = seg ? seg[0] : null;
  const s = get();
  if (s.ayah !== ayah) {
    // Leaving a repeated range/ayah resets its counter for the next pass.
    const resetRepeat =
      repeat.mode === "ayah" ? { repeatLeft: repeat.times } : {};
    set({ ayah, word, ...resetRepeat });
    void updateMediaSession();
  } else if (s.word !== word) set({ word });
}

/* ---------------- Loading ---------------- */

export async function playSurah(surah: number, fromAyah = 1, opts: { reciterId?: string; autoplay?: boolean } = {}) {
  const token = ++loadToken;
  const reciterId = opts.reciterId ?? get().reciterId;
  const reciter = getReciter(reciterId);
  const { repeat } = get();
  set({
    surah,
    ayah: reciter.engine === "surah" ? null : fromAyah,
    word: null,
    reciterId,
    status: "loading",
    position: 0,
    duration: 0,
    repeatLeft: repeat.mode === "off" ? 0 : repeat.times,
  });
  timestamps = null;
  preloader.removeAttribute("src");

  try {
    if (!navigator.onLine && !playableOffline(reciterId, surah)) {
      set({ status: "idle", surah: null, ayah: null });
      toast(i18n.t("player.needsInternet"));
      return;
    }
    if (reciter.engine === "surah" && !reciter.surahs.includes(surah)) {
      set({ status: "error" });
      toast(i18n.t("player.missingSurah"));
      return;
    }
    let src: string;
    if (reciter.engine === "segments") {
      const file = await fetchTimestamps(reciter.qdcId, surah);
      if (token !== loadToken) return;
      timestamps = file.timestamps;
      src = file.audio_url;
      pendingSeekMs = fromAyah > 1 ? timestamps[fromAyah - 1]?.timestamp_from ?? 0 : null;
    } else if (reciter.engine === "ayah") {
      src = ayahFileUrl(reciter, surah, fromAyah, await globalAyah(surah, fromAyah));
      if (token !== loadToken) return;
    } else {
      src = surahFileUrl(reciter, surah);
    }
    audio.src = src;
    audio.preload = "auto";
    audio.playbackRate = get().speed;
    audio.volume = get().volume;
    void updateMediaSession();
    if (opts.autoplay !== false) await audio.play();
    if (reciter.engine === "ayah") void preloadNextAyah();
  } catch (e) {
    if ((e as Error).name === "AbortError" || token !== loadToken) return;
    set({ status: "error" });
    toast(i18n.t("player.loadError"));
  }
}

async function preloadNextAyah() {
  const { surah, ayah, reciterId } = get();
  const r = getReciter(reciterId);
  if (r.engine !== "ayah" || !surah || !ayah) return;
  if (ayah >= (await versesCount(surah))) return;
  preloader.src = ayahFileUrl(r, surah, ayah + 1, await globalAyah(surah, ayah + 1));
}

async function playAyahFile(ayah: number) {
  const { surah, reciterId } = get();
  const r = getReciter(reciterId);
  if (!surah || r.engine !== "ayah") return;
  set({ ayah, word: null });
  audio.src = ayahFileUrl(r, surah, ayah, await globalAyah(surah, ayah));
  audio.playbackRate = get().speed;
  void updateMediaSession();
  await audio.play().catch(() => {});
  void preloadNextAyah();
}

async function onEnded() {
  const { surah, ayah, reciterId, repeat, repeatLeft } = get();
  const r = getReciter(reciterId);
  if (!surah) return;

  if (r.engine === "ayah" && ayah) {
    if (repeat.mode === "ayah" && repeatLeft > 1) {
      set({ repeatLeft: repeatLeft - 1 });
      return afterGap(() => void playAyahFile(ayah));
    }
    if (repeat.mode === "range" && ayah === repeat.to && repeatLeft > 1) {
      set({ repeatLeft: repeatLeft - 1 });
      return afterGap(() => void playAyahFile(repeat.from));
    }
    if (repeat.mode === "ayah") set({ repeatLeft: repeat.times });
    if (ayah < (await versesCount(surah))) return void playAyahFile(ayah + 1);
  }
  if (r.engine === "segments" && repeat.mode === "range" && repeatLeft > 1 && timestamps) {
    set({ repeatLeft: repeatLeft - 1 });
    const from = timestamps[repeat.from - 1].timestamp_from / 1000;
    return afterGap(() => {
      audio.currentTime = from;
      void audio.play();
    });
  }
  await onSurahEnd();
}

async function onSurahEnd() {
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
    return void playSurah(next.surah, 1, { reciterId: next.reciterId });
  }
  if (s.autoContinue && s.surah && s.surah < 114) {
    const r = getReciter(s.reciterId);
    let n = s.surah + 1;
    if (r.engine === "surah") while (n <= 114 && !r.surahs.includes(n)) n++;
    if (n <= 114 && canPlay(s.reciterId, n)) return void playSurah(n, 1);
    if (n <= 114) toast(i18n.t("player.needsInternet"));
  }
  set({ status: "paused" });
}

/* ---------------- Controls ---------------- */

export function toggle() {
  clearTimeout(gapTimer); // the user's own play/pause wins over a pending repeat
  if (!audio.src) {
    const { surah } = get();
    if (surah) void playSurah(surah, get().ayah ?? 1);
    return;
  }
  if (audio.paused) void audio.play();
  else audio.pause();
}

export function pause() {
  clearTimeout(gapTimer);
  audio.pause();
}

export function seek(seconds: number) {
  if (!audio.src) return;
  audio.currentTime = Math.max(0, Math.min(seconds, audio.duration || seconds));
}

export async function goToAyah(ayah: number) {
  const { surah, reciterId } = get();
  if (!surah) return;
  const r = getReciter(reciterId);
  const count = await versesCount(surah);
  if (ayah < 1 || ayah > count) return;
  if (r.engine === "segments" && timestamps) {
    audio.currentTime = timestamps[ayah - 1].timestamp_from / 1000;
    set({ ayah });
    if (audio.paused) void audio.play();
  } else if (r.engine === "ayah") void playAyahFile(ayah);
}

export async function nextAyah() {
  const { ayah, surah, reciterId } = get();
  if (getReciter(reciterId).engine === "surah") return seek(audio.currentTime + 10);
  if (!surah || !ayah) return;
  if (ayah >= (await versesCount(surah))) return nextSurah();
  return goToAyah(ayah + 1);
}

export async function prevAyah() {
  const { ayah, reciterId } = get();
  if (getReciter(reciterId).engine === "surah") return seek(audio.currentTime - 10);
  if (!ayah) return;
  return goToAyah(Math.max(1, ayah - 1));
}

export function nextSurah() {
  const { surah } = get();
  if (surah && surah < 114) void playSurah(surah + 1, 1);
}

export function prevSurah() {
  const { surah } = get();
  if (surah && surah > 1) void playSurah(surah - 1, 1);
}

export function setSpeed(speed: number) {
  set({ speed });
  audio.playbackRate = speed;
}

export function setVolume(volume: number) {
  set({ volume });
  audio.volume = volume;
}

export function setReciter(id: string, reciter?: Reciter) {
  if (reciter?.engine === "surah") set({ extraReciters: { ...get().extraReciters, [id]: reciter } });
  const { surah, ayah, status } = get();
  set({ reciterId: id });
  if (surah && status !== "idle") void playSurah(surah, ayah ?? 1, { reciterId: id, autoplay: status === "playing" });
}

export function setRepeat(repeat: ReturnType<typeof get>["repeat"]) {
  set({ repeat, repeatLeft: repeat.mode === "off" ? 0 : repeat.times });
  if (repeat.mode === "range") {
    const { ayah } = get();
    if (ayah && (ayah < repeat.from || ayah > repeat.to)) void goToAyah(repeat.from);
  }
}

export function setSleep(mode: "off" | "surah" | number) {
  clearTimeout(sleepTimer);
  if (mode === "off" || mode === "surah") return set({ sleep: { mode } });
  const until = Date.now() + mode * 60_000;
  set({ sleep: { mode: "time", until, minutes: mode } });
  sleepTimer = setTimeout(() => {
    audio.pause();
    set({ sleep: { mode: "off" } });
  }, mode * 60_000);
}

export function enqueue(item: QueueItem) {
  set({ queue: [...get().queue, item] });
  toast(i18n.t("player.queued"));
}

export function stop() {
  loadToken++;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  preloader.removeAttribute("src");
  timestamps = null;
  clearTimeout(sleepTimer);
  set({ status: "idle", surah: null, ayah: null, word: null, position: 0, duration: 0, expanded: false, sleep: { mode: "off" } });
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
}
