import { get as idbGet } from "idb-keyval";
import { idbStore } from "@/lib/storage";
import { getJson } from "@/lib/api/http";
import { QURAN_COM } from "@/lib/api/quran";
import { loadChapters } from "@/lib/quran-local";
import { canDownloadAudio, downloadAudio, isDownloaded, useDownloads } from "@/lib/offline";
import { ayahFileUrl, surahFileUrl, type Reciter } from "./reciters";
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
  const plan = await planSurah(r, surah);
  if (!plan) return false;
  return downloadAudio(audioItemId(r.id, surah), title, plan.urls, plan.extra);
}

/** Total bytes for the whole mushaf, before asking the user to confirm (null = unknown). */
export async function fullMushafSize(r: Reciter): Promise<number | null> {
  if (r.engine === "segments") {
    const d = await getJson<{ audio_files: { file_size: number }[] }>(`${QURAN_COM}/chapter_recitations/${r.qdcId}`);
    return d.audio_files.reduce((a, f) => a + (f.file_size || 0), 0);
  }
  return null;
}

/** Queue every surah, one after another (each one is its own deletable item). */
export async function downloadAll(r: Reciter, titleFor: (surah: number) => string, shouldStop: () => boolean) {
  const surahs = r.engine === "surah" ? r.surahs : Array.from({ length: 114 }, (_, i) => i + 1);
  for (const s of surahs) {
    if (shouldStop()) break;
    if (isDownloaded(audioItemId(r.id, s))) continue;
    const ok = await downloadSurah(r, s, titleFor(s));
    if (!ok && useDownloads.getState().active[audioItemId(r.id, s)]?.status === "error") break;
  }
}

/** Timestamps saved with a download (offline ayah highlighting). */
export const savedTimestamps = <T>(qdcId: number | string, surah: number) => idbGet<T>(timestampsKey(qdcId, surah), idbStore);
