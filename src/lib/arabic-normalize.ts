const HARAKAT = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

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
