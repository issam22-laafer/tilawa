import raw from "@/data/sunan.json";
import type { Lang } from "@/features/settings/store";
import { searchIn, translationOf, type Sunnah, type Three } from "./model";

export * from "./model";

/**
 * The sunnahs, by subject. Built by scripts/build-sunan.mjs: the hadiths are cut letter for letter out of the two
 * Sahihs and, when graded sahih or hasan, the four Sunan (a few are from other books, with their source); the titles and the explanations are ours. Only the pages of the section (and search) load this file.
 */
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

export const sunnahPath = (slug: string, id: string) => `/sunan/${slug}#${id}`;
/** Every word typed is in the title, the explanation, the subject or the hadith; a match in the title comes first. */
export const searchSunan = (q: string, lang: Lang) =>
  searchIn(ALL, q, ({ category, item }) => [
    item.title[lang],
    `${category.title[lang]} ${item.title[lang]}`,
    `${category.title[lang]} ${item.title[lang]} ${item.how[lang]} ${item.text} ${lang === "ar" ? "" : translationOf(item, lang).text}`,
  ]);
