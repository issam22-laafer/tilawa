const HARAKAT = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

/** Strip harakat/tatweel and fold letter variants so "الْبَقَرَة" matches "البقره". */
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
    .replace(/[\s\-'’`]+/g, " ")
    .trim();
}
