import { useMemo } from "react";
import { QURAN_FONT_FAMILY, useSettings } from "@/features/settings/store";
import { useJuzs, useQuranSearch, useVerse } from "@/lib/api/quran";
import { warshHolding } from "@/lib/quran-match";
import { useWarsh, WARSH_FONT, warshAt, warshToCopy } from "@/lib/warsh";

/**
 * The Quran as the reader chose to read it, for every list, card and panel outside the pages: the text, the font and
 * the numbers of that riwayah. Links, bookmarks and the last place read stay on the Hafs numbers.
 */
const useWarshText = (enabled = true) => {
  const chosen = useSettings((s) => s.riwaya === "warsh") && enabled;
  const q = useWarsh(chosen);
  return { chosen, q, surahs: chosen ? q.data?.surahs : undefined };
};

export function useAyahNumbers() {
  const { surahs } = useWarshText();
  return useMemo(
    () => ({
      /** The number shown for a Hafs ayah. */
      at: (surah: number, ayah: number) => (surahs ? warshAt(surahs[surah - 1], ayah).ayah : Math.floor(ayah)),
      /** The Hafs ayah (for links) of a number the reader typed. */
      hafs: (surah: number, shown: number) => (surahs ? (surahs[surah - 1][shown - 1]?.at ?? shown) : shown),
      /** How many ayahs a surah has (`hafs`: as Hafs counts them). */
      count: (surah: number, hafs: number) => surahs?.[surah - 1].length ?? hafs,
    }),
    [surahs],
  );
}

/** What a search of the text found, as the ayahs of the riwayah being read: each once, with its place for links. */
export function useFoundAyahs(q: string) {
  const { surahs } = useWarshText();
  const res = useQuranSearch(q);
  const data = useMemo(() => {
    if (!res.data) return undefined;
    const seen = new Set<string>();
    const matches = res.data.matches.flatMap((m) => {
      const own = surahs && warshHolding(surahs[m.surah - 1], m.ayah, q);
      const place = own ? own.at : m.ayah;
      const key = `${m.surah}:${place}`;
      if ((surahs && !own) || seen.has(key)) return [];
      seen.add(key);
      // `same`: the same words as the plain text searched, not a longer or a shorter ayah.
      return [{ key, surah: m.surah, place, ayah: own ? own.ayah : m.ayah, plain: m.text, warsh: own?.text, same: !own || (own.from === own.to && own.at === m.ayah && !surahs![m.surah - 1].some((v) => v !== own && v.from <= m.ayah && v.to >= m.ayah)) }];
    });
    return { count: res.data.count - (res.data.matches.length - matches.length), matches };
  }, [res.data, surahs, q]);
  return { data, isPending: res.isPending, isError: res.isError, refetch: res.refetch };
}

/** The part of a surah that is in a juz. */
export interface JuzPart {
  surah: number;
  /** As shown. */
  from: number;
  to: number;
  /** The same in the numbers of Hafs, for links and progress. */
  start: number;
  end: number;
  whole: boolean;
}

/** The 30 juz, each with its parts: those of Warsh begin at places of their own. */
export function useJuzParts() {
  const { surahs } = useWarshText();
  const juzs = useJuzs();
  const parts = useMemo<JuzPart[][] | undefined>(() => {
    if (surahs) {
      const all: JuzPart[][] = Array.from({ length: 30 }, () => []);
      surahs.forEach((list, i) => {
        for (const v of list) {
          const last = all[v.juz - 1].at(-1);
          if (last?.surah === i + 1) Object.assign(last, { to: v.ayah, end: v.to });
          else all[v.juz - 1].push({ surah: i + 1, from: v.ayah, to: v.ayah, start: v.from, end: v.to, whole: false });
        }
      });
      for (const p of all.flat()) p.whole = p.from === 1 && p.to === surahs[p.surah - 1].length;
      return all;
    }
    return juzs.data?.map((j) =>
      Object.entries(j.verse_mapping).map(([s, range]) => {
        const [from, to = from] = range.split("-").map(Number);
        const last = juzs.data.filter((x) => x.verse_mapping[s]).at(-1)!.verse_mapping[s].split("-").map(Number).at(-1);
        return { surah: Number(s), from, to, start: from, end: to, whole: from === 1 && to === last };
      }),
    );
  }, [surahs, juzs.data]);
  return { ...juzs, data: parts };
}

/** How much of a juz was read, in percent, from the furthest ayah reached in each surah. */
export function juzRead(parts: JuzPart[], progress: Record<number, number>) {
  let [read, all] = [0, 0];
  for (const p of parts) {
    read += Math.max(0, Math.min(progress[p.surah] ?? 0, p.end) - p.start + 1);
    all += p.end - p.start + 1;
  }
  return all ? (read / all) * 100 : 0;
}

export interface ReadingAyah {
  /** Its number in the text shown. */
  ayah: number;
  text: string;
  /** The font the text is written for: the two always go together. */
  family: string;
  /** The text in plain Unicode, to copy and share. */
  plain: string;
  /** Its number among the ayahs of Warsh, when it is one of them. */
  warshAyah?: number;
}

/** One ayah by its Hafs key. */
export function useReadingAyah(key: string | null) {
  const { chosen, q, surahs } = useWarshText(!!key);
  const family = QURAN_FONT_FAMILY[useSettings((s) => s.quranFont)];
  const verse = useVerse(chosen ? null : key);
  const [s, a] = (key ?? "0:0").split(":").map(Number);
  let data: ReadingAyah | undefined;
  if (surahs) {
    const v = warshAt(surahs[s - 1], a);
    data = { ayah: v.ayah, text: v.text, plain: warshToCopy(v.text), family: WARSH_FONT, warshAyah: v.ayah };
  } else if (!chosen && verse.data) data = { ayah: Math.floor(a), text: verse.data.text_uthmani, plain: verse.data.text_uthmani, family };
  const { isPending, isError, refetch } = chosen ? q : verse;
  return { data, isPending, isError, refetch };
}
