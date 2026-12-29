import { useQuery } from "@tanstack/react-query";
import { getJson } from "@/lib/api/http";
import { queryClient, restored } from "@/lib/queryClient";
import { loadSurah } from "@/lib/quran-local";
import { colour } from "./tajweedText";

/**
 * quran.com's marked text of a surah, kept on the device for reading offline. Only this is kept: the coloured words are
 * made again from the app's own text, or a word corrected by an update would go on showing as it was.
 */
const rules = (surah: number) =>
  restored.then(() =>
    queryClient.fetchQuery({
      queryKey: ["tajweed-rules", surah],
      staleTime: Infinity,
      queryFn: async ({ signal }) => {
        const d = await getJson<{ verses: { verse_key: string; text_uthmani_tajweed: string }[] }>(`https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=${surah}`, signal);
        return Object.fromEntries(d.verses.map((v) => [v.verse_key, v.text_uthmani_tajweed])) as Record<string, string>;
      },
    }),
  );

/**
 * Tajweed colours: quran.com's rules on the words of the bundled text (tajweedText.ts). Fetched per surah
 * when the option is on; the service worker keeps it (api.quran.com is stale-while-revalidate), so a surah read once
 * stays coloured offline.
 */
export function useTajweed(surah: number, enabled: boolean) {
  const q = useQuery({
    queryKey: ["tajweed-colours", surah],
    enabled,
    staleTime: Infinity,
    queryFn: async () => {
      const [raw, own] = await Promise.all([rules(surah), loadSurah(surah)]);
      return Object.fromEntries(
        own.flatMap((v) => {
          const text = raw[v.verse_key];
          return text ? [[v.verse_key, colour(v.words.filter((w) => w.char_type_name === "word").map((w) => w.text_uthmani), text)]] : [];
        }),
      ) as Record<string, string>;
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
