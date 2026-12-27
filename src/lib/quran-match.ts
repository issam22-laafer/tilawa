/** Where a search, made on the plain spelling, falls in the text as it is written in the mushaf. Pure: checked in Node. */
import { normalizeArabic } from "./arabic-normalize";
import { MARK_ONLY, splitWords } from "./quran-words";

/** Same letters whatever their form, one for one. */
const VARIANTS: Record<string, string> = { "ٱ": "ا", "أ": "ا", "إ": "ا", "آ": "ا", "ة": "ه", "ى": "ي", "ؤ": "و", "ئ": "ي" };
const fold = (s: string) => [...s].map((c) => VARIANTS[c] ?? c).join("");

/** The first and last word matched, counted in the words of the mushaf; null when they can't be told for sure. */
export function matchedWords(plain: string, words: string[], q: string): [number, number] | null {
  const needle = fold(normalizeArabic(q));
  let tokens = plain.split(/\s+/).filter((w) => w && !MARK_ONLY.test(w));
  // "يا أيها" and "يا ابن أم" are written as one word in the mushaf.
  if (tokens.length !== words.length) tokens = tokens.reduce<string[]>((out, w) => (/^و?يا$/.test(out.at(-1) ?? "") ? [...out.slice(0, -1), `${out.at(-1)} ${w}`] : [...out, w]), []);
  if (!needle || tokens.length !== words.length) return null;
  const hay = fold(tokens.join(" "));
  const at = hay.indexOf(needle);
  if (at < 0) return null;
  // Which word a letter is in.
  let end = -1;
  const ends = tokens.map((w) => (end += w.length + 1));
  const wordAt = (i: number) => ends.findIndex((e) => i < e);
  return [wordAt(at), wordAt(at + needle.length - 1)];
}

/** For a text with a spelling of its own (Warsh): the words whose letters are those searched for. */
export function matchedLetters(words: string[], q: string): [number, number] | null {
  const letters = (s: string) => fold(normalizeArabic(s)).replace(/[اء\s]/g, "");
  const wanted = q.trim().split(/\s+/).map(letters).filter(Boolean);
  const own = words.map(letters);
  if (!wanted.length) return null;
  for (let i = 0; i + wanted.length <= own.length; i++) if (wanted.every((w, k) => own[i + k].includes(w))) return [i, i + wanted.length - 1];
  return null;
}

export { splitWords };
