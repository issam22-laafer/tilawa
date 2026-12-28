import { delMany, get, set } from "idb-keyval";
import { downloadText, getTextPack, runDownload, useDownloads } from "@/lib/offline";
import { loadVerse } from "@/lib/quran-local";
import { idbStore } from "@/lib/storage";
import type { TafsirId } from "@/features/settings/store";

/**
 * The books of tafsir, online ayah by ayah or downloaded whole. Those of quran.com come a surah at a time and are kept
 * compressed ("tafsir:<id>:<surah>" in IndexedDB); two come from alquran.cloud in one file, as the translations do.
 */
const API = "https://api.quran.com/api/v4/tafsirs";

/** `bytes`: about what it takes on the device, said before it is downloaded. */
export const TAFSIRS: { id: TafsirId; lang: "ar" | "en"; ar: string; en: string; bytes: number }[] = [
  { id: 16, lang: "ar", ar: "التفسير الميسر", en: "Al-Muyassar", bytes: 2100000 },
  { id: 91, lang: "ar", ar: "تفسير السعدي", en: "As-Sa'di", bytes: 1_700_000 },
  { id: 14, lang: "ar", ar: "تفسير ابن كثير", en: "Ibn Kathir (Arabic)", bytes: 3_700_000 },
  { id: 15, lang: "ar", ar: "تفسير الطبري", en: "At-Tabari", bytes: 8_000_000 },
  { id: 90, lang: "ar", ar: "تفسير القرطبي", en: "Al-Qurtubi", bytes: 5_300_000 },
  { id: 94, lang: "ar", ar: "تفسير البغوي", en: "Al-Baghawi", bytes: 2_100_000 },
  { id: 93, lang: "ar", ar: "التفسير الوسيط", en: "Al-Wasit (Tantawi)", bytes: 4_800_000 },
  { id: "jalalayn", lang: "ar", ar: "تفسير الجلالين", en: "Al-Jalalayn", bytes: 2100000 },
  { id: 169, lang: "en", ar: "ابن كثير (مختصر، بالإنجليزية)", en: "Ibn Kathir (abridged, English)", bytes: 3_400_000 },
];

/** Those that are one file of alquran.cloud. */
const EDITIONS: Partial<Record<string, string>> = { 16: "ar.muyassar", jalalayn: "ar.jalalayn" };

/** What it is called among the downloads. */
export const tafsirItemId = (id: TafsirId) => (EDITIONS[id] ? `text:${EDITIONS[id]}` : `tafsir:${id}`);

/** Tafsir HTML → plain paragraphs (no markup from the API ever reaches the DOM). */
export function tafsirToParagraphs(html: string): string[] {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  doc.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  const blocks = doc.querySelectorAll("p, h1, h2, h3, h4, li, div > div");
  const parts = blocks.length
    ? [...blocks].map((b) => b.textContent ?? "")
    : (doc.body.textContent ?? "").split(/\n+/);
  return parts.map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** The paragraphs of each ayah of a surah; none where the book says nothing of it. */
type Surah = Record<number, string[]>;

const through = (data: BodyInit, by: ReadableWritablePair<Uint8Array, BufferSource>) => new Response(new Response(data).body!.pipeThrough(by));

async function keep(key: string, surah: Surah): Promise<number> {
  const text = JSON.stringify(surah);
  // Four times smaller. Without it (Safari before 16.4) the text is kept as it is.
  const data = typeof CompressionStream === "undefined" ? text : await through(text, new CompressionStream("gzip")).arrayBuffer();
  await set(key, data, idbStore);
  return typeof data === "string" ? data.length * 2 : data.byteLength;
}

async function kept(key: string): Promise<Surah | undefined> {
  const data = await get<string | ArrayBuffer>(key, idbStore);
  if (!data) return undefined;
  return JSON.parse(typeof data === "string" ? data : await through(data, new DecompressionStream("gzip")).text()) as Surah;
}

async function fetchSurah(id: TafsirId, surah: number, signal: AbortSignal): Promise<Surah> {
  const res = await fetch(`${API}/${id}/by_chapter/${surah}?per_page=300`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { tafsirs } = (await res.json()) as { tafsirs: { verse_key: string; text: string }[] };
  if (!tafsirs?.length) throw new Error(`no tafsir ${id} for ${surah}`);
  const out: Surah = {};
  let last: string[] = [];
  for (const t of tafsirs) {
    // Ayahs explained together: the text is with the first, and the others come empty.
    const p = tafsirToParagraphs(t.text ?? "");
    if (p.length) last = p;
    out[Number(t.verse_key.split(":")[1])] = last;
  }
  return out;
}

const SURAHS = Array.from({ length: 114 }, (_, i) => i + 1);

/** The whole book. One that stopped halfway goes on from there. */
export function downloadTafsir(id: TafsirId, title: string): Promise<boolean> {
  const edition = EDITIONS[id];
  if (edition) return downloadText(edition, title);
  const keys = SURAHS.map((s) => `tafsir:${id}:${s}`);
  const total = TAFSIRS.find((x) => x.id === id)?.bytes ?? 0;
  return runDownload(`tafsir:${id}`, title, total, () => void downloadTafsir(id, title), async (signal, received) => {
    let size = 0;
    let next = 0;
    const worker = async () => {
      while (next < SURAHS.length && !signal.aborted) {
        const i = next++;
        const old = await get<string | ArrayBuffer>(keys[i], idbStore);
        const added = old ? (typeof old === "string" ? old.length * 2 : old.byteLength) : await keep(keys[i], await fetchSurah(id, SURAHS[i], signal));
        size += added;
        received(size);
      }
    };
    const all = await Promise.allSettled(Array.from({ length: 4 }, worker));
    if (signal.aborted) {
      await delMany(keys, idbStore);
      throw new DOMException("cancelled", "AbortError");
    }
    const failed = all.find((r) => r.status === "rejected");
    if (failed) throw failed.reason;
    return { size, idbKeys: keys };
  });
}

/** The last surah read, not to unpack it again for each of its ayahs. */
let open: { key: string; surah: Promise<Surah | undefined> } | null = null;
useDownloads.subscribe((s, before) => {
  if (s.items !== before.items) open = null;
});

/** The tafsir of an ayah from what is downloaded; undefined when that book is not. */
export async function downloadedTafsir(id: TafsirId, verseKey: string): Promise<string[] | undefined> {
  const edition = EDITIONS[id];
  if (edition) {
    const pack = await getTextPack(edition);
    const v = pack && (await loadVerse(verseKey));
    return pack && v ? tafsirToParagraphs(pack[v.id - 1]) : undefined;
  }
  const [s, a] = verseKey.split(":");
  const key = `tafsir:${id}:${s}`;
  if (open?.key !== key) open = { key, surah: kept(key) };
  const surah = await open.surah.catch(() => undefined);
  if (!surah) open = null;
  return surah && (surah[Number(a)] ?? []);
}
