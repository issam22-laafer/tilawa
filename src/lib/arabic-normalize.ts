// The last ones are those of lib/warsh-place.ts, for the signs of Warsh.
const HARAKAT = /[ؐ-ًؚ-ٰٟۖ-ۭـ\u200C\u2022\u2380-\u2387]/g;

/** Whether a name answers what was typed: every word of it, in any order, and "عبد الباسط" as well as "عبدالباسط". */
export function nameMatches(name: string, typed: string): boolean {
  // "Husary" for Hussary, "al ajmi" for Al-Ajmi.
  const plain = (x: string) => normalizeArabic(x).replace(/([a-z])\1/g, "$1").replace(/['’-]/g, " ").replace(/ +/g, " ").trim();
  const q = plain(typed);
  if (!q) return true;
  const n = plain(name);
  return n.replace(/ /g, "").includes(q.replace(/ /g, "")) || q.split(" ").every((w) => n.includes(w));
}

/** Strip harakat/tatweel and fold letter variants so "الْبَقَرَة" matches "البقره", and "Tétouan" matches "tetouan". */
export function normalizeArabic(input: string): string {
  return input
    .replace(HARAKAT, "")
    .replace(/[ٱأإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/^سوره\s*/, "")
    .toLowerCase()
    .replace(/[\u00c0-\u024f\u1e00-\u1eff]+/g, (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
    .replace(/[\s\-'’`]+/g, " ")
    .trim();
}

/** What nobody types in a search: vowels, a wasla, the small signs over the letters, the brackets of an ayah. */
const MUSHAF_SIGNS = /[\u064B-\u065E\u0670\u0671\u06D6-\u06ED﴿]/;
/** Without the brackets of an ayah and the "[البقرة: 255]" after it. */
export const withoutReference = (text: string) => text.replace(/\[[^\]]*\]?|[﴿﴾]/g, " ").trim() || text;
/**
 * What is left of an ayah whichever way it is written: the mushaf writes ٱلۡعَٰلَمِينَ, ٱلصَّلَوٰةَ and يَٰٓأَيُّهَا where one
 * types العالمين, الصلاة and يا أيها. Without long vowels, hamzas, spaces and doubled letters they are the same.
 */
export const letterBones = (text: string) =>
  // A sad under a small seen is written with either. The full stop: "سورة" is dropped only where it begins a name.
  normalizeArabic(`.${text.replace(/ص/g, "س")}`).replace(/[^\u0621-\u064A\u066E-\u06D3]|[اويءىٮے]/g, "").replace(/(.)\1+/g, "$1");
/** For text copied from a mushaf (with "[البقرة: 255]" after it, maybe): its bones. Null for anything typed. */
export const copiedAyah = (typed: string) => {
  if (!MUSHAF_SIGNS.test(typed)) return null;
  const bones = letterBones(withoutReference(typed));
  return bones.length > 3 ? bones : null;
};
