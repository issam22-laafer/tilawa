import raw from "@/data/sunan.json";
import { normalizeArabic } from "@/lib/arabic-normalize";
import type { Lang } from "@/features/settings/store";
import type { Hadith } from "@/features/hadith/api";

/**
 * The sunnahs, by subject. Built by scripts/build-sunan.mjs: the hadiths are cut letter for letter out of the two
 * Sahihs and, when graded sahih or hasan, the four Sunan (a few are from other books, with their source); the titles and the explanations are ours. Only the pages of the section (and search) load this file.
 */
type Three = Record<Lang, string>;
export interface Sunnah {
  id: string;
  title: Three;
  how: Three;
  book?: "bukhari" | "muslim" | "abudawud" | "tirmidhi" | "nasai" | "ibnmajah";
  /** The number in the address of the hadith's page. */
  number?: number;
  /** Muslim's usual number (Abd al-Baqi's edition), when it is another one. */
  known?: number;
  section?: number;
  /** [scholar, grade] of a hadith of the four Sunan; the two Sahihs need none. */
  grades?: [string, string][];
  /** One of those scholars called it weak: the reader is told. */
  differ?: boolean;
  /** For a hadith outside the six books, instead of book and number: where it is, who graded it, what else to know. */
  source?: { name: Three; site: Three; url: string; grade: Three; note?: Three };
  text: string;
  /** The words to say in it: where each part starts and ends in `text`. */
  say?: [number, number][];
  /** The hadith goes on in the book. */
  rest?: boolean;
  /** Two hadiths outside the six books have no translation we may show. */
  en?: string;
  /** There is no French edition of at-Tirmidhi. */
  fr?: string;
}
/** The subjects come in these groups, in this order. */
export const GROUPS = ["prayer", "dhikr", "day", "people", "seasons"] as const;
export type Group = (typeof GROUPS)[number];
export interface SunanCategory {
  slug: string;
  group: Group;
  title: Three;
  about: Three;
  items: Sunnah[];
}

export const SUNAN = raw as unknown as SunanCategory[];
const ALL = SUNAN.flatMap((category) => category.items.map((item) => ({ category, item })));
export const SUNAN_COUNT = ALL.length;

/** The sunnah of a day: every one of them comes once before any comes back, and two days running are never of one subject. */
export function sunnahOfDay(date: Date) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return ALL[(day * 37) % ALL.length];
}

/** The text cut into plain words and words to say. */
export function parts(x: Sunnah): { text: string; say: boolean }[] {
  const out: { text: string; say: boolean }[] = [];
  let at = 0;
  for (const [a, b] of x.say ?? []) {
    if (a > at) out.push({ text: x.text.slice(at, a), say: false });
    out.push({ text: x.text.slice(a, b), say: true });
    at = b;
  }
  if (at < x.text.length) out.push({ text: x.text.slice(at), say: false });
  return out;
}

export const sunnahPath = (slug: string, id: string) => `/sunan/${slug}#${id}`;
/** As the hadith pages know it, for saving it to the Library; null when it isn't in the six books. */
export const asHadith = (x: Sunnah): Hadith | null =>
  x.book && x.number && x.section !== undefined
    ? { book: x.book, number: x.number, arabicNumber: x.known ?? null, section: x.section, text: x.text, grades: (x.grades ?? []).map(([name, grade]) => ({ name, grade })) }
    : null;
/** The translation shown with a sunnah: English where there is no French one. */
export const translationOf = (x: Sunnah, lang: Lang) => (lang === "fr" && x.fr ? { text: x.fr, lang: "fr" } : { text: x.en ?? "", lang: "en" });

/** Every word typed is in the title, the explanation, the subject or the hadith; a match in the title comes first. */
export function searchSunan(q: string, lang: Lang) {
  const typed = normalizeArabic(q).toLowerCase().split(/\s+/).filter(Boolean);
  if (!typed.length) return [];
  const has = (s: string) => {
    const text = normalizeArabic(s).toLowerCase();
    return typed.every((w) => text.includes(w));
  };
  const rank = ({ category, item }: (typeof ALL)[number]) =>
    has(item.title[lang]) ? 1 : has(`${category.title[lang]} ${item.title[lang]}`) ? 2 : has(`${category.title[lang]} ${item.title[lang]} ${item.how[lang]} ${item.text} ${lang === "ar" ? "" : translationOf(item, lang).text}`) ? 3 : 0;
  return ALL.map((x) => ({ ...x, rank: rank(x) }))
    .filter((x) => x.rank)
    .sort((a, b) => a.rank - b.rank);
}
