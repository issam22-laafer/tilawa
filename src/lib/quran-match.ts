/** Where a search, made on the plain spelling, falls in the text as it is written in the mushaf. Pure: checked in Node. */
import { letterBones, normalizeArabic } from "./arabic-normalize";
import { MARK_ONLY, splitWords } from "./quran-words";

/** Same letters whatever their form, one for one. */
const VARIANTS: Record<string, string> = { "ٱ": "ا", "أ": "ا", "إ": "ا", "آ": "ا", "ة": "ه", "ى": "ي", "ؤ": "و", "ئ": "ي", "ے": "ي" };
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

const letters = (s: string) => fold(normalizeArabic(s)).replace(/[اء\s]/g, "");
/** How a word of the mushaf answers one typed, the surest first: the same letters, holding them, the same but for the long vowels. */
const ANSWERS: ((own: string, typed: string) => boolean)[] = [
  (own, typed) => letters(own) === letters(typed),
  (own, typed) => letters(own).includes(letters(typed)),
  (own, typed) => letterBones(typed).length > 1 && letterBones(own).includes(letterBones(typed)),
];

/** For a text with a spelling of its own (Warsh): the words whose letters are those searched for. */
export function matchedLetters(words: string[], q: string, answers = ANSWERS): [number, number] | null {
  const wanted = q.trim().split(/\s+/).filter(letters);
  if (!wanted.length) return null;
  for (const answer of answers) for (let i = 0; i + wanted.length <= words.length; i++) if (wanted.every((w, k) => answer(words[i + k], w))) return [i, i + wanted.length - 1];
  return null;
}

/**
 * The ayah of Warsh a result is shown as: one ayah of Hafs can be in two of them, and then it is the one with the words
 * searched for. None for the basmala of al-Fatihah, which Warsh does not count.
 */
export function warshHolding<T extends { from: number; to: number; text: string }>(surah: T[], hafs: number, q: string): T | undefined {
  const near = surah.filter((v) => v.from <= hafs && v.to >= hafs);
  if (near.length > 1)
    for (const answer of ANSWERS) {
      const own = near.find((v) => matchedLetters(splitWords(v.text), q, [answer]));
      if (own) return own;
    }
  return near[0];
}

export { splitWords };
