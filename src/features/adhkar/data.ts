import { useQuery } from "@tanstack/react-query";
import { getJson } from "@/lib/api/http";
import bundled from "@/data/adhkar/morning-evening.json";

/**
 * Morning/evening: bundled from Seen-Arabic/Morning-And-Evening-Adhkar-DB (MIT, see
 * src/data/adhkar/LICENSE-Seen-Arabic.txt), with its hadith sources.
 * Other chapters: Hisn al-Muslim, fetched from hisnmuslim.com's public API at runtime and cached.
 */

export interface Dhikr {
  id: string;
  text: string;
  count: number;
  countLabel?: string;
  fadl?: string;
  source?: string;
  translation?: string;
}

export interface Category {
  slug: string;
  title: string;
  items: Dhikr[];
  attribution: string;
}

interface BundledItem {
  order: number;
  type: number; // 0 both, 1 morning, 2 evening
  content: string;
  count: number;
  count_ar: string;
  count_en: string;
  fadl_ar: string;
  fadl_en: string;
  source_ar: string;
  source_en: string;
  translation_en: string;
}

/** Built-in categories (slug → Hisn al-Muslim chapter id, or bundled). */
export const CORE: { slug: string; key: string; hisn?: number }[] = [
  { slug: "morning", key: "adhkar.morning" },
  { slug: "evening", key: "adhkar.evening" },
  { slug: "after-prayer", key: "adhkar.afterPrayer", hisn: 25 },
  { slug: "sleep", key: "adhkar.sleep", hisn: 28 },
  { slug: "waking", key: "adhkar.waking", hisn: 1 },
];

export function bundledCategory(slug: "morning" | "evening", lang: string, title: string): Category {
  const type = slug === "morning" ? 1 : 2;
  const en = lang !== "ar";
  return {
    slug,
    title,
    attribution: "Seen Arabic — Morning & Evening Adhkar DB (MIT)",
    items: (bundled as BundledItem[])
      .filter((x) => x.type === 0 || x.type === type)
      .sort((a, b) => a.order - b.order)
      .map((x) => ({
        id: String(x.order),
        text: x.content,
        count: x.count,
        countLabel: en ? x.count_en : x.count_ar,
        fadl: (en ? x.fadl_en : x.fadl_ar) || undefined,
        source: (en ? x.source_en : x.source_ar) || undefined,
        translation: en ? x.translation_en || undefined : undefined,
      })),
  };
}

interface HisnChapter {
  ID: number;
  TITLE: string;
}
interface HisnItem {
  ID: string | number;
  ARABIC_TEXT: string;
  TRANSLATED_TEXT?: string;
  REPEAT?: string | number;
}

/** The source's titles have letters in their joined forms, and here and there a vowel before its letter ("دعاء ُلبس"). */
const cleanTitle = (s: string) => s.trim().replace(/[\uFE70-\uFEFC]/g, (c) => c.normalize("NFKC")).replace(/(^|\s)([\u064B-\u0652]+)\s*([\u0621-\u064A])/g, "$1$3$2");

/** In a few of its texts a vowel stands after a space ("السَّجْدَة ِ،"): back to its letter. */
export const joinVowels = (s: string) =>
  s.replace(/([\u0621-\u064A])([\u064B-\u0652]*)\s+([\u064B-\u0652]+)(?![\u0621-\u0652])/g, (_, letter: string, has: string, stray: string) =>
    letter + has + [...stray].filter((c) => (c === "\u0651" ? !has.includes(c) : !/[\u064B-\u0650\u0652]/.test(has))).join(""));

const hisnLang = (lang: string) => (lang === "en" ? "en" : "ar");

export function useHisnChapters(lang: string) {
  const l = hisnLang(lang);
  return useQuery({
    queryKey: ["hisn-index", l, 2],
    staleTime: 30 * 24 * 60 * 60 * 1000,
    queryFn: ({ signal }) =>
      getJson<Record<string, HisnChapter[]>>(`https://www.hisnmuslim.com/api/${l}/husn_${l}.json`, signal).then(
        (d) => (Object.values(d)[0] ?? []).map((c) => ({ ...c, TITLE: cleanTitle(c.TITLE) })),
      ),
  });
}

export function useHisnChapter(id: number | null, lang: string) {
  const l = hisnLang(lang);
  return useQuery({
    queryKey: ["hisn-chapter", id, l, 3],
    enabled: id != null,
    staleTime: 30 * 24 * 60 * 60 * 1000,
    queryFn: async ({ signal }) => {
      const d = await getJson<Record<string, HisnItem[]>>(`https://www.hisnmuslim.com/api/${l}/${id}.json`, signal);
      const [title, items] = Object.entries(d)[0] ?? ["", []];
      return {
        title: cleanTitle(title),
        items: items.map<Dhikr>((x) => ({
          id: String(x.ID),
          text: joinVowels(x.ARABIC_TEXT.trim()),
          count: Math.max(1, Number(x.REPEAT) || 1),
          translation: l === "en" ? x.TRANSLATED_TEXT?.trim() || undefined : undefined,
        })),
      };
    },
  });
}
