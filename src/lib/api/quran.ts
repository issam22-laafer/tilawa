import { queryOptions, useQueries, useQuery } from "@tanstack/react-query";
import { loadChapters, loadJuzs, loadSurah, loadVerse, pageStartKey } from "@/lib/quran-local";
import { getTextPack } from "@/lib/offline";
import { getJson } from "./http";
import type { TafsirId } from "@/features/settings/store";

export const QURAN_COM = "https://api.quran.com/api/v4";
const ALQURAN = "https://api.alquran.cloud/v1";
const FOREVER = Infinity;
export const TOTAL_PAGES = 604;

export interface Chapter {
  id: number;
  revelation_place: "makkah" | "madinah";
  revelation_order: number;
  bismillah_pre: boolean;
  name_simple: string;
  name_arabic: string;
  verses_count: number;
  pages: [number, number];
}

export interface Juz {
  juz_number: number;
  verse_mapping: Record<string, string>;
  first_verse_id: number;
  verses_count: number;
}

export interface VerseLite {
  id: number; // global ayah number (1–6236)
  verse_key: string;
  text_uthmani: string;
}

export interface Word {
  position: number;
  char_type_name: "word" | "end" | string;
  text_uthmani: string;
  page_number: number;
  line_number: number;
  translation?: { text: string | null };
  transliteration?: { text: string | null };
}

export interface Verse {
  id: number;
  verse_number: number;
  verse_key: string;
  text_uthmani: string;
  page_number: number;
  juz_number: number;
  hizb_number: number;
  sajdah_number: number | null;
  words: Word[];
}

/** Surah list — bundled, works offline. */
export function useChapters() {
  return useQuery({ queryKey: ["chapters"], queryFn: loadChapters, staleTime: FOREVER, gcTime: FOREVER });
}

/** Juz list — bundled, works offline. */
export function useJuzs() {
  return useQuery({ queryKey: ["juzs"], queryFn: loadJuzs, staleTime: FOREVER, gcTime: FOREVER });
}

/** One ayah by key ("2:255") — bundled, works offline. */
export function useVerse(key: string | null) {
  return useQuery({
    queryKey: ["verse", key],
    enabled: !!key,
    queryFn: async (): Promise<VerseLite> => {
      const v = await loadVerse(key!);
      if (!v) throw new Error(`no ayah ${key}`);
      return { id: v.id, verse_key: v.verse_key, text_uthmani: v.text_uthmani };
    },
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
}

/** Whole surah with words, pages, juz, sajdah — bundled and precached, so every surah opens offline. */
export function useChapterVerses(chapter: number | null) {
  const q = useQuery({
    queryKey: ["chapter-verses", chapter],
    enabled: !!chapter,
    queryFn: () => loadSurah(chapter!),
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
  return { ...q, partial: undefined as Verse[] | undefined };
}

export interface WordMeaning {
  translation: string | null;
  transliteration: string | null;
}

/**
 * Word-by-word meanings (online extra, cached once fetched). Keyed "surah:ayah:position".
 * Only requested when the reader needs them (word-by-word on, or a word was tapped).
 */
export function useWordMeanings(chapter: number | null, enabled: boolean) {
  return useQuery({
    queryKey: ["word-meanings", chapter],
    enabled: !!chapter && enabled,
    queryFn: async ({ signal }) => {
      const fields = "words=true&word_fields=text_uthmani&fields=text_uthmani&per_page=50";
      type R = { verses: { verse_key: string; words: (Word & { translation?: { text: string | null }; transliteration?: { text: string | null } })[] }[]; pagination: { total_pages: number } };
      const first = await getJson<R>(`${QURAN_COM}/verses/by_chapter/${chapter}?${fields}&page=1`, signal);
      const rest = await Promise.all(
        Array.from({ length: first.pagination.total_pages - 1 }, (_, i) =>
          getJson<R>(`${QURAN_COM}/verses/by_chapter/${chapter}?${fields}&page=${i + 2}`, signal),
        ),
      );
      const map: Record<string, WordMeaning> = {};
      for (const page of [first, ...rest])
        for (const v of page.verses)
          for (const w of v.words)
            if (w.char_type_name === "word")
              map[`${v.verse_key}:${w.position}`] = { translation: w.translation?.text ?? null, transliteration: w.transliteration?.text ?? null };
      return map;
    },
    staleTime: FOREVER,
    gcTime: 7 * 24 * 60 * 60 * 1000,
  });
}

/**
 * One ayah's word meanings: a single small request, so a tapped word shows its meaning at once while the surah's
 * full list (useWordMeanings, several pages) is still loading. Keyed by word position.
 */
export function useVerseWordMeanings(verseKey: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ["word-meanings-verse", verseKey],
    enabled: !!verseKey && enabled,
    retry: 1,
    queryFn: async ({ signal }) => {
      type R = { verse: { words: (Word & { translation?: { text: string | null }; transliteration?: { text: string | null } })[] } };
      const d = await getJson<R>(`${QURAN_COM}/verses/by_key/${verseKey}?words=true&word_fields=text_uthmani`, signal);
      const map: Record<number, WordMeaning> = {};
      for (const w of d.verse.words)
        if (w.char_type_name === "word") map[w.position] = { translation: w.translation?.text ?? null, transliteration: w.transliteration?.text ?? null };
      return map;
    },
    staleTime: FOREVER,
    gcTime: 7 * 24 * 60 * 60 * 1000,
  });
}

/** Strip footnote markers and any HTML from translation text. */
export function cleanTranslation(html: string): string {
  return html
    .replace(/<sup[^>]*>.*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Translations: numeric ids from quran.com (online, cached), "aq:<edition>" from a downloaded pack (offline). */
export function useChapterTranslations(chapter: number | null, ids: (number | string)[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["chapter-translation", chapter, id],
      enabled: !!chapter,
      networkMode: typeof id === "string" ? ("always" as const) : ("offlineFirst" as const),
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        if (typeof id === "string") {
          const pack = await getTextPack(id.replace(/^aq:/, ""));
          if (!pack) throw new Error("not downloaded");
          const chapters = await loadChapters();
          let start = 0;
          for (let i = 0; i < chapter! - 1; i++) start += chapters[i].verses_count;
          return pack.slice(start, start + chapters[chapter! - 1].verses_count);
        }
        return getJson<{ translations: { text: string }[] }>(
          `${QURAN_COM}/quran/translations/${id}?chapter_number=${chapter}`,
          signal,
        ).then((d) => d.translations.map((t) => cleanTranslation(t.text)));
      },
      staleTime: FOREVER,
      gcTime: FOREVER,
    })),
  });
}

export interface TranslationResource {
  id: number;
  name: string;
  author_name: string;
  language_name: string;
}

export function useTranslationResources() {
  return useQuery({
    queryKey: ["translation-resources"],
    queryFn: ({ signal }) =>
      getJson<{ translations: TranslationResource[] }>(`${QURAN_COM}/resources/translations`, signal).then((d) =>
        d.translations.filter((t) => t.name !== "Transliteration"),
      ),
    staleTime: 7 * 24 * 60 * 60 * 1000,
  });
}

export const TAFSIRS: { id: TafsirId; lang: "ar" | "en"; ar: string; en: string }[] = [
  { id: 16, lang: "ar", ar: "التفسير الميسر", en: "Al-Muyassar" },
  { id: 91, lang: "ar", ar: "تفسير السعدي", en: "As-Sa'di" },
  { id: 14, lang: "ar", ar: "تفسير ابن كثير", en: "Ibn Kathir (Arabic)" },
  { id: 15, lang: "ar", ar: "تفسير الطبري", en: "At-Tabari" },
  { id: 90, lang: "ar", ar: "تفسير القرطبي", en: "Al-Qurtubi" },
  { id: 94, lang: "ar", ar: "تفسير البغوي", en: "Al-Baghawi" },
  { id: 93, lang: "ar", ar: "التفسير الوسيط", en: "Al-Wasit (Tantawi)" },
  { id: "jalalayn", lang: "ar", ar: "تفسير الجلالين", en: "Al-Jalalayn" },
  { id: 169, lang: "en", ar: "ابن كثير (مختصر، بالإنجليزية)", en: "Ibn Kathir (abridged, English)" },
];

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

const tafsirQuery = (id: TafsirId, key: string) =>
  queryOptions({
    queryKey: ["tafsir", id, key],
    queryFn: async ({ signal }) => {
      if (id === "jalalayn") {
        const d = await getJson<{ data: { text: string } }>(`${ALQURAN}/ayah/${key}/ar.jalalayn`, signal);
        return tafsirToParagraphs(d.data.text);
      }
      // Al-Muyassar can be downloaded in full (Settings → Offline); use it when present.
      if (id === 16) {
        const pack = await getTextPack("ar.muyassar");
        const v = pack && (await loadVerse(key));
        if (pack && v) return tafsirToParagraphs(pack[v.id - 1]);
      }
      const d = await getJson<{ tafsir: { text: string } }>(`${QURAN_COM}/tafsirs/${id}/by_ayah/${key}`, signal);
      return tafsirToParagraphs(d.tafsir.text);
    },
    staleTime: FOREVER,
    gcTime: 7 * 24 * 60 * 60 * 1000,
  });

/** The tafsir of one ayah or several (an ayah of Warsh can cover up to three of Hafs), as one text. */
export function useTafsir(id: TafsirId, keys: string[]) {
  return useQueries({
    queries: keys.map((key) => tafsirQuery(id, key)),
    combine: (all) => ({
      // Some books explain neighbouring ayahs together and give each the same text: once is enough.
      data: all.every((q) => q.data) ? all.flatMap((q, i) => (i && q.data!.join() === all[i - 1].data!.join() ? [] : q.data!)) : undefined,
      isPending: all.some((q) => q.isPending),
      isError: all.some((q) => q.isError),
      refetch: () => all.forEach((q) => q.isError && void q.refetch()),
    }),
  });
}

export interface SearchMatch {
  text: string;
  surah: number;
  ayah: number;
}

let worker: Worker | null = null;
let seq = 0;
/** Offline full-text search in a Web Worker over the bundled diacritic-free text. */
function searchInWorker(q: string, limit = 300): Promise<{ count: number; matches: SearchMatch[] }> {
  worker ??= new Worker(new URL("../../workers/search.worker.ts", import.meta.url), { type: "module" });
  const id = ++seq;
  return new Promise((resolve, reject) => {
    const onMsg = (e: MessageEvent<{ id: number; count: number; matches: SearchMatch[]; error?: string }>) => {
      if (e.data.id !== id) return;
      worker!.removeEventListener("message", onMsg);
      if (e.data.error) reject(new Error(e.data.error));
      else resolve({ count: e.data.count, matches: e.data.matches });
    };
    worker!.addEventListener("message", onMsg);
    worker!.postMessage({ id, q, limit });
  });
}

export function useQuranSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["quran-search", term],
    enabled: term.length >= 2,
    queryFn: () => searchInWorker(term),
    staleTime: FOREVER,
    networkMode: "always",
  });
}

/** First ayah on a mushaf page (khatma "continue") — computed from bundled data. */
export function usePageStart(page: number | null) {
  return useQuery({
    queryKey: ["page-start", page],
    enabled: !!page,
    queryFn: () => pageStartKey(page!),
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
}

/** Per-ayah recitation file (fallback engine). */
export function ayahAudioUrl(globalAyah: number, edition = "ar.alafasy") {
  return `https://cdn.islamic.network/quran/audio/128/${edition}/${globalAyah}.mp3`;
}
