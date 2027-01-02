import { normalizeArabic } from "@/lib/arabic-normalize";
import type { Lang } from "@/features/settings/store";
import type { Hadith } from "@/features/hadith/api";

/** What the sunnahs (data.ts) and the du'as (features/duas/data.ts) have in common, without the texts of either. */
export type Three = Record<Lang, string>;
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

/** As the hadith pages know it, for saving it to the Library; null when it isn't in the six books. */
export const asHadith = (x: Sunnah): Hadith | null =>
  x.book && x.number && x.section !== undefined
    ? { book: x.book, number: x.number, arabicNumber: x.known ?? null, section: x.section, text: x.text, grades: (x.grades ?? []).map(([name, grade]) => ({ name, grade })) }
    : null;
/** The translation shown with a sunnah: English where there is no French one. */
export const translationOf = (x: Sunnah, lang: Lang) => (lang === "fr" && x.fr ? { text: x.fr, lang: "fr" } : { text: x.en ?? "", lang: "en" });

/** The items where every word typed is found, best first: `fields` gives the texts of one, from the most telling to the least. */
export function searchIn<T>(all: T[], q: string, fields: (x: T) => string[]) {
  const typed = normalizeArabic(q).toLowerCase().split(/\s+/).filter(Boolean);
  if (!typed.length) return [];
  const has = (s: string) => {
    const text = normalizeArabic(s).toLowerCase();
    return typed.every((w) => text.includes(w));
  };
  return all
    .map((x) => ({ ...x, rank: fields(x).findIndex(has) + 1 }))
    .filter((x) => x.rank)
    .sort((a, b) => a.rank - b.rank);
}
