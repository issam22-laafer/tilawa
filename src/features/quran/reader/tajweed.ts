import { useQuery } from "@tanstack/react-query";
import { loadHafsWords } from "@/lib/hafs";
import { loadSurah } from "@/lib/quran-local";
import { colour } from "./tajweedText";

/**
 * Tajweed colours, made from the bundled text itself (tajweedText.ts), so offline too. `complex`: on the words as the
 * King Fahd Complex writes them, for the pages of the mushaf (lib/hafs.ts).
 */
export function useTajweed(surah: number, enabled: boolean, complex = false) {
  const q = useQuery({
    queryKey: ["tajweed-colours", surah, complex],
    enabled,
    staleTime: Infinity,
    networkMode: "always",
    queryFn: async () => {
      const [verses, written] = await Promise.all([loadSurah(surah), complex ? loadHafsWords(surah) : null]);
      return Object.fromEntries(verses.map((v, i) => [v.verse_key, colour(v.words.filter((w) => w.char_type_name === "word").map((w) => w.text_uthmani), written?.[i])]));
    },
  });
  // A disabled query keeps its cached data: turning the option off must take the colours away too.
  return enabled ? q.data : undefined;
}

/** An ayah's coloured text as one inner-HTML string per word (index = position - 1), for views that render word by word. */
export const tajweedWords = (html: string) =>
  `${html} `
    .split(/<\/span> (?=<span data-w="|$)/)
    .slice(0, -1)
    .map((w) => w.replace(/^<span data-w="\d+">/, ""));

/** The legend, grouped the way printed tajweed mushafs colour them. */
export const TAJWEED_LEGEND = [
  { cls: "madda_necessary", key: "maddNecessary" },
  { cls: "madda_obligatory", key: "maddObligatory" },
  { cls: "madda_permissible", key: "maddPermissible" },
  { cls: "madda_normal", key: "maddNormal" },
  { cls: "ghunnah", key: "ghunnah" },
  { cls: "ikhafa", key: "ikhfa" },
  { cls: "iqlab", key: "iqlab" },
  { cls: "idgham_wo_ghunnah", key: "idgham" },
  { cls: "qalaqah", key: "qalqalah" },
  { cls: "ham_wasl", key: "silent" },
] as const;
