import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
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

export function useChapters() {
  return useQuery({
    queryKey: ["chapters"],
    queryFn: ({ signal }) =>
      getJson<{ chapters: Chapter[] }>(`${QURAN_COM}/chapters?language=ar`, signal).then((d) => d.chapters),
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
}

export function useJuzs() {
  return useQuery({
    queryKey: ["juzs"],
    queryFn: async ({ signal }) => {
      const d = await getJson<{ juzs: Juz[] }>(`${QURAN_COM}/juzs`, signal);
      // The API returns every juz twice — keep one per juz_number.
      const byNumber = new Map<number, Juz>();
      for (const j of d.juzs) if (!byNumber.has(j.juz_number)) byNumber.set(j.juz_number, j);
      return [...byNumber.values()].sort((a, b) => a.juz_number - b.juz_number);
    },
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
}

export function useVerse(key: string | null) {
  return useQuery({
    queryKey: ["verse", key],
    enabled: !!key,
    queryFn: ({ signal }) =>
      getJson<{ verse: VerseLite }>(`${QURAN_COM}/verses/by_key/${key}?fields=text_uthmani`, signal).then((d) => ({
        ...d.verse,
        text_uthmani: d.verse.text_uthmani.trim(),
      })),
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
}

/**
 * Whole surah with words, page/juz numbers. Paged by 50 and cached forever (IndexedDB via the persister).
 * The first page is published under a side key as soon as it lands, so long surahs start rendering
 * before the remaining pages arrive.
 */
export function useChapterVerses(chapter: number | null) {
  const qc = useQueryClient();
  const full = useQuery({
    queryKey: ["chapter-verses", chapter],
    enabled: !!chapter,
    queryFn: async ({ signal }) => {
      const fields = "words=true&word_fields=text_uthmani,page_number,line_number&fields=text_uthmani&per_page=50";
      const first = await getJson<{ verses: Verse[]; pagination: { total_pages: number } }>(
        `${QURAN_COM}/verses/by_chapter/${chapter}?${fields}&page=1`,
        signal,
      );
      qc.setQueryData(["chapter-verses-first", chapter], first.verses.map((v) => ({ ...v, text_uthmani: v.text_uthmani.trim() })));
      const rest = await Promise.all(
        Array.from({ length: first.pagination.total_pages - 1 }, (_, i) =>
          getJson<{ verses: Verse[] }>(`${QURAN_COM}/verses/by_chapter/${chapter}?${fields}&page=${i + 2}`, signal),
        ),
      );
      return [first, ...rest]
        .flatMap((p) => p.verses)
        .map((v) => ({ ...v, text_uthmani: v.text_uthmani.trim() }));
    },
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
  // Observer only: filled by setQueryData above; the queryFn just reads what's there.
  const first = useQuery<Verse[] | null>({
    queryKey: ["chapter-verses-first", chapter],
    queryFn: () => qc.getQueryData<Verse[]>(["chapter-verses-first", chapter]) ?? null,
    enabled: false,
    staleTime: FOREVER,
  });
  return { ...full, partial: full.data ? undefined : (first.data ?? undefined) };
}

/** Strip footnote markers and any HTML from translation text. */
export function cleanTranslation(html: string): string {
  return html
    .replace(/<sup[^>]*>.*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function useChapterTranslations(chapter: number | null, ids: number[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["chapter-translation", chapter, id],
      enabled: !!chapter,
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getJson<{ translations: { text: string }[] }>(
          `${QURAN_COM}/quran/translations/${id}?chapter_number=${chapter}`,
          signal,
        ).then((d) => d.translations.map((t) => cleanTranslation(t.text))),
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

export function useTafsir(id: TafsirId, key: string | null) {
  return useQuery({
    queryKey: ["tafsir", id, key],
    enabled: !!key,
    queryFn: async ({ signal }) => {
      if (id === "jalalayn") {
        const d = await getJson<{ data: { text: string } }>(`${ALQURAN}/ayah/${key}/ar.jalalayn`, signal);
        return tafsirToParagraphs(d.data.text);
      }
      const d = await getJson<{ tafsir: { text: string } }>(`${QURAN_COM}/tafsirs/${id}/by_ayah/${key}`, signal);
      return tafsirToParagraphs(d.tafsir.text);
    },
    staleTime: FOREVER,
    gcTime: 7 * 24 * 60 * 60 * 1000,
  });
}

export interface SearchMatch {
  text: string;
  surah: number;
  ayah: number;
}

export function useQuranSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["quran-search", term],
    enabled: term.length >= 2,
    queryFn: async ({ signal }) => {
      const res = await fetch(`${ALQURAN}/search/${encodeURIComponent(term)}/all/quran-simple-clean`, { signal });
      if (res.status === 404) return { count: 0, matches: [] as SearchMatch[] };
      if (!res.ok) throw new Error(`search ${res.status}`);
      const d = (await res.json()) as {
        data: { count: number; matches: { text: string; numberInSurah: number; surah: { number: number } }[] };
      };
      return {
        count: d.data.count,
        matches: d.data.matches.map((m) => ({ text: m.text, surah: m.surah.number, ayah: m.numberInSurah })),
      };
    },
    staleTime: 24 * 60 * 60 * 1000,
  });
}

/** First ayah on a mushaf page (for the khatma "continue" jump). */
export function usePageStart(page: number | null) {
  return useQuery({
    queryKey: ["page-start", page],
    enabled: !!page,
    queryFn: ({ signal }) =>
      getJson<{ verses: { verse_key: string }[] }>(
        `${QURAN_COM}/verses/by_page/${page}?per_page=1&fields=text_uthmani`,
        signal,
      ).then((d) => d.verses[0].verse_key),
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
}

/** Per-ayah recitation file (fallback engine). */
export function ayahAudioUrl(globalAyah: number, edition = "ar.alafasy") {
  return `https://cdn.islamic.network/quran/audio/128/${edition}/${globalAyah}.mp3`;
}
