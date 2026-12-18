/**
 * Split text_uthmani into the same words as quran.com's word list (whose positions recitation
 * timings use). The text writes Quranic annotation marks as separate tokens; they belong to a word:
 * a mark after a word attaches to it, a leading mark (e.g. ۞ rub el-hizb) attaches to the next word.
 * Shared by scripts/build-quran-data.ts (which verifies it against the API for all 6236 ayahs).
 */
export const MARK_ONLY = /^[ۖ-ࣰۭ-ࣿؕ-ؚ]+$/;

export function splitWords(u: string): string[] {
  const out: string[] = [];
  let lead = "";
  for (const tok of u.split(/\s+/).filter(Boolean)) {
    if (MARK_ONLY.test(tok)) {
      if (out.length) out[out.length - 1] += ` ${tok}`;
      else lead += `${tok} `;
    } else {
      out.push(lead + tok);
      lead = "";
    }
  }
  return out;
}
