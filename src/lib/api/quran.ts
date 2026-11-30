import { useQuery } from "@tanstack/react-query";
import { getJson } from "./http";

const QURAN_COM = "https://api.quran.com/api/v4";
const FOREVER = Infinity;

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
  juz_number?: number;
  page_number?: number;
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
      getJson<{ verse: VerseLite }>(
        `${QURAN_COM}/verses/by_key/${key}?fields=text_uthmani`,
        signal,
      ).then((d) => ({ ...d.verse, text_uthmani: d.verse.text_uthmani.trim() })),
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
}

/** Per-ayah recitation file (fallback engine; full player arrives in phase 3). */
export function ayahAudioUrl(globalAyah: number, edition = "ar.alafasy") {
  return `https://cdn.islamic.network/quran/audio/128/${edition}/${globalAyah}.mp3`;
}
