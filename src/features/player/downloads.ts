import { get as idbGet } from "idb-keyval";
import { create } from "zustand";
import { idbStore } from "@/lib/storage";
import { getJson } from "@/lib/api/http";
import { QURAN_COM } from "@/lib/api/quran";
import { loadChapters } from "@/lib/quran-local";
import { cancelDownload, canDownloadAudio, downloadAudio, downloadFailed, isDownloaded, remoteSize, useDownloads, watchStop } from "@/lib/offline";
import i18n from "@/lib/i18n";
import { toast } from "@/components/ui/Toast";
import { ayahFileUrl, surahFileUrl, WARSH, type Reciter } from "./reciters";
import { fetchReadTimings, readKey } from "@/lib/api/mp3quran";

/** What to fetch so one surah of one reciter plays offline. */
export const audioItemId = (reciterId: string, surah: number) => `audio:${reciterId}:${surah}`;
export const timestampsKey = (qdcId: number | string, surah: number) => `rec:${qdcId}:${surah}`;

interface Plan {
  urls: string[];
  extra: [string, unknown][];
}

async function planSurah(r: Reciter, surah: number): Promise<Plan | null> {
  if (r.engine === "segments") {
    const file = await getJson<{ audio_file: { audio_url: string } }>(`${QURAN_COM}/chapter_recitations/${r.qdcId}/${surah}?segments=true`);
    return { urls: [file.audio_file.audio_url], extra: [[timestampsKey(r.qdcId, surah), file.audio_file]] };
  }
  if (r.engine === "surah") {
    if (!r.surahs.includes(surah)) return null;
    return { urls: [surahFileUrl(r, surah)], extra: r.read ? [[timestampsKey(readKey(r.read), surah), await fetchReadTimings(r.read, surah)]] : [] };
  }
  // Per-ayah reciter: every ayah file of the surah.
  const chapters = await loadChapters();
  let start = 0;
  for (let i = 0; i < surah - 1; i++) start += chapters[i].verses_count;
  const urls = Array.from({ length: chapters[surah - 1].verses_count }, (_, i) => ayahFileUrl(r, surah, i + 1, start + i + 1));
  return { urls, extra: [] };
}

/** Whether this reciter's files can be stored (their host must send CORS headers). */
export function reciterDownloadable(r: Reciter): boolean {
  if (r.engine === "segments") return true; // download.quranicaudio.com sends CORS
  if (r.engine === "surah") return canDownloadAudio(surahFileUrl(r, r.surahs[0] ?? 1));
  return canDownloadAudio(ayahFileUrl(r, 1, 1, 1));
}

export async function downloadSurah(r: Reciter, surah: number, title: string): Promise<boolean> {
  // The library lists the recordings of Warsh too, but without what it takes to follow them.
  r = WARSH.find((x) => x.id === r.id) ?? r;
  const stopped = watchStop(audioItemId(r.id, surah));
  let plan: Plan | null;
  try {
    plan = await planSurah(r, surah);
  } catch {
    if (stopped()) return false;
    downloadFailed(audioItemId(r.id, surah), title, () => void downloadSurah(r, surah, title));
    return false;
  }
  if (!plan || stopped()) return false;
  return downloadAudio(audioItemId(r.id, surah), title, plan.urls, plan.extra);
}

/** What is still to come of the whole mushaf, in bytes, before asking the user to confirm (null = unknown). */
export async function fullMushafSize(r: Reciter): Promise<number | null> {
  if (r.engine === "surah") {
    const left = r.surahs.filter((s) => !isDownloaded(audioItemId(r.id, s)));
    let i = 0;
    const sizes: number[] = [];
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (i < left.length) {
        const size = await remoteSize(surahFileUrl(r, left[i++]));
        if (size) sizes.push(size);
      }
    }));
    return sizes.length > left.length / 2 ? (sizes.reduce((a, b) => a + b, 0) * left.length) / sizes.length : null;
  }
  if (r.engine === "segments") {
    const d = await getJson<{ audio_files: { file_size: number }[] }>(`${QURAN_COM}/chapter_recitations/${r.qdcId}`);
    return d.audio_files.reduce((a, f) => a + (f.file_size || 0), 0);
  }
  return null;
}

/** The whole recitation being downloaded: one at a time, for the entire app, so any page can show it and stop it. */
export const useWhole = create<{ id: string | null; name: string; done: number; total: number }>(() => ({ id: null, name: "", done: 0, total: 0 }));
let current: string | null = null;

export function stopWhole() {
  useWhole.setState({ id: null });
  if (current) cancelDownload(current);
}

/** Download every surah, one after another (each one is its own deletable item). Ends at the first that fails or is cancelled. */
export async function downloadWhole(r: Reciter, name: string, titleFor: (surah: number) => string) {
  stopWhole();
  const surahs = r.engine === "surah" ? r.surahs : Array.from({ length: 114 }, (_, i) => i + 1);
  const left = surahs.filter((s) => !isDownloaded(audioItemId(r.id, s)));
  const mine = { id: r.id, name, done: surahs.length - left.length, total: surahs.length };
  useWhole.setState(mine);
  const running = () => useWhole.getState().name === name && useWhole.getState().id === r.id;
  for (const s of left) {
    if (!running()) return;
    current = audioItemId(r.id, s);
    // Asked for by itself a moment ago: wait for it rather than skip it.
    const ok = useDownloads.getState().active[current]?.status === "running" ? await settled(current) : await downloadSurah(r, s, titleFor(s));
    if (!running()) return;
    if (!ok) {
      const failed = useDownloads.getState().active[current];
      if (failed?.status === "error")
        toast(i18n.t(failed.error === "space" ? "offline.noSpace" : "listen.downloadFailed"), { action: { label: i18n.t("common.retry"), run: () => void downloadWhole(r, name, titleFor) } });
      break;
    }
    useWhole.setState((x) => ({ done: x.done + 1 }));
  }
  current = null;
  useWhole.setState({ id: null });
}
const settled = (id: string) =>
  new Promise<boolean>((done) => {
    const off = useDownloads.subscribe((s) => {
      if (s.active[id]?.status === "running") return;
      off();
      done(!!s.items[id]);
    });
  });

/** Timestamps saved with a download (offline ayah highlighting). */
export const savedTimestamps = <T>(qdcId: number | string, surah: number) => idbGet<T>(timestampsKey(qdcId, surah), idbStore);
