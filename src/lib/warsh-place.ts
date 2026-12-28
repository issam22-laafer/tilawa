/**
 * The Warsh ayah in which a Hafs ayah begins (in its own file: scripts/check-warsh.ts runs it under plain Node). Where a
 * second one begins within the same Hafs ayah (59 times: Ayat al-Kursi is two), its place is a tenth further: 255.1.
 */
export function warshAt<T extends { to: number }>(surah: T[], place: number) {
  const i = surah.findIndex((v) => v.to >= Math.floor(place));
  if (i < 0) return surah[surah.length - 1];
  return (!Number.isInteger(place) && surah[i + 1]) || surah[i];
}
/** The place of each ayah: the Hafs ayah it begins in, or that and a tenth when it is not the first to. */
export const placed = <T extends { from: number; to: number }>(surah: T[]): (T & { at: number })[] => surah.map((v) => ({ ...v, at: warshAt(surah, v.from) === v ? v.from : v.from + 0.1 }));
/** Whether a saved place is this ayah's. */
export const isAt = (v: { at: number; to: number }, place: number) => (Number.isInteger(v.at) && Number.isInteger(place) ? place >= v.at && place <= v.to : place === v.at);

/**
 * What to explain for a Hafs ayah while reading Warsh: the Warsh ayah it is in, whole (`from`–`to`, in Hafs numbers), and
 * every Warsh ayah those numbers fall in (one ayah of Hafs can be two of Warsh, or the other way round).
 */
export function warshGroup<T extends { from: number; to: number }>(surah: T[], hafsAyah: number) {
  const { from, to } = warshAt(surah, hafsAyah);
  return { from, to, list: surah.filter((v) => v.from <= to && v.to >= from) };
}

/**
 * Where the second hizb of each juz begins, as [surah, ayah] in the numbers of Warsh. The text marks its eighths of a
 * hizb (۞), 16 to a juz, so it is the ninth; an eighth that opens with a surah has no mark, and there the place is the
 * one of the Madinah mushaf (scripts/check-warsh.ts holds the list against the marks).
 */
export const HALF_JUZ: [number, number][] = [
  [2, 75], [2, 201], [3, 15], [3, 171], [4, 86], [5, 25], [6, 37], [7, 4], [7, 171], [9, 34],
  [10, 26], [11, 83], [13, 21], [16, 51], [17, 99], [20, 1], [22, 1], [24, 21], [26, 111], [28, 51],
  [31, 21], [34, 24], [37, 145], [40, 41], [43, 23], [48, 18], [55, 1], [62, 1], [72, 1], [87, 1],
];
/** The hizb of an ayah of Warsh. */
export function warshHizb(surah: number, v: { ayah: number; juz: number }) {
  const [s, a] = HALF_JUZ[v.juz - 1];
  return v.juz * 2 - (surah < s || (surah === s && v.ayah < a) ? 1 : 0);
}
