import raw from "@/data/duas.json";
import type { Lang } from "@/features/settings/store";
import { searchIn, type Sunnah, type Three } from "@/features/sunan/model";

/**
 * The du'as transmitted from the Prophet ﷺ, by subject. Built with the sunnahs by scripts/build-sunan.mjs, by the same
 * rules: the texts are those of the books, letter for letter, from the two Sahihs or graded sahih or hasan; the titles and
 * the explanations are ours. Only the pages of the section (and search) load this file.
 */
export interface Dua extends Sunnah {
  /** Its words in `text`, always there. */
  say: [number, number][];
  /** What its words mean: from the translation of the hadith, or ours when that one has none. */
  mean: { en: string; fr: string };
}
export interface DuaSubject {
  slug: string;
  title: Three;
  about: Three;
  items: Dua[];
}

export const DUAS = raw as unknown as DuaSubject[];
const ALL = DUAS.flatMap((subject) => subject.items.map((item) => ({ subject, item })));
export const DUAS_COUNT = ALL.length;

/** The du'a of a day: every one of them comes once before any comes back. */
export function duaOfDay(date: Date) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return ALL[(day * 37) % ALL.length];
}

/** Its words alone; in several pieces when something else stands between them in the hadith. */
export const wordsOf = (x: Dua) => x.say.map(([a, b]) => x.text.slice(a, b));
export const meaningOf = (x: Dua, lang: Lang) => x.mean[lang === "fr" ? "fr" : "en"];
export const duaPath = (slug: string, id: string) => `/duas/${slug}#${id}`;

/** A match in the title comes first, then one in the du'a itself. */
export const searchDuas = (q: string, lang: Lang) =>
  searchIn(ALL, q, ({ subject, item }) => [item.title[lang], `${subject.title[lang]} ${item.title[lang]}`, wordsOf(item).join(" "), `${subject.title[lang]} ${item.title[lang]} ${item.how[lang]} ${item.text} ${lang === "ar" ? "" : meaningOf(item, lang)}`]);
