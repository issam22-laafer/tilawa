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

/**
 * The signs that the font puts elsewhere than the printed mushaf of Madinah does: as the text has them, as they are shown
 * (98 words with signs of our own, U+2022 and U+2380 to U+2387, scripts/build-warsh-dot.ts), and back again.
 */
const PRINTED: [written: RegExp, shown: string, back: RegExp, text: string][] = [
  // The eased hamza of "umma" (23:44): an alef and a dot.
  [/\u0627\u06DF\u064F/g, "\u0627\u2022", /\u0627\u2022/g, "\u0627\u06DF\u064F"],
  // "faddara'tum" (2:71): the hamza over its small alef.
  [/\u0670\u0621\u0652/g, "\u2387", /\u2387/g, "\u0670\u0621\u0652"],
  // A changed or eased hamza, a dot with its vowel over it: "ala" (2:12), "ila" (2:141), "yuwakhidhukum" (2:223), "li'alla" (2:149).
  [/\u0627\u06EC\u064E/g, "\u0627\u06EC\u2380", /\u2380/g, "\u064E"],
  [/\u0627\u06EA\u0650/g, "\u0627\u06EA\u2381", /\u2381/g, "\u0650"],
  [/\u0648\u06EC\u064E/g, "\u0648\u2382", /\u2382/g, "\u06EC\u064E"],
  [/\u064A\u06EC\u064E(\S*)/g, "\u064A$1\u2383", /\u064A(\S*)\u2383/g, "\u064A\u06EC\u064E$1"],
  // "a'amantum" (7:122): the dot, and a small alef.
  [/\u0627\u06EC\u0670/g, "\u0627\u06EC\u2384", /\u2384/g, "\u0670"],
  // "adh-dhakarayn" (6:144): a line before the alef, where its hamza was dropped.
  [/\u0627\u0670\u0653/g, "\u2385\u0627\u0653", /\u2385\u0627/g, "\u0627\u0670"],
  // "alihatan" (21:98), its hamza changed to a ya: the dot and its vowel before the alef.
  [/\u0627\u06DF\u064E/g, "\u2386\u0627", /\u2386\u0627/g, "\u0627\u06DF\u064E"],
  // "wala" with a madd: the alef is the right limb, so print has the madd there and the vowel on the left. Browsers make one
  // letter of an alef and its madd, and the font then has them the other way round; a non-joiner keeps the two apart.
  [/(\u0644\u0651?\u064E\u0627)\u0653/g, "$1\u200C\u0653", /\u200C/g, ""],
];
/** An ayah of Warsh as it is shown: with every sign where the printed mushaf has it. */
export const warshDrawn = (text: string) => PRINTED.reduce((t, [written, shown]) => t.replace(written, shown), text);
/** The same as it is written in the text. */
export const warshWritten = (shown: string) => PRINTED.reduce((t, [, , back, text]) => t.replace(back, text), shown);

/**
 * An ayah of Warsh to copy or share. The Complex's font draws a few signs that its text leaves out, and the reader sees
 * them; in another font they would be missing. Written as our text of Hafs has the word (17:7), as 9:12 has the eased hamza,
 * and as every other word with that ending or that dot.
 */
export const warshToCopy = (text: string) =>
  warshWritten(text)
    .replace(/(\u064A\u064E\u0633\u064F\u0640)(\u0654\u064F\u0648\u0627)/, "$1\u06E5\u0653\u0640$2") // 17:7
    .replace(/(\u0644\u0650\u0627\u064E)(\u0647\u064E\u0628\u064E)/, "$1\u06EC$2") // 19:18
    .replace(/([\u0623\u0627]\u064E)\u0626\u0650/g, "$1\u064A\u06EA")
    .replace(/(\u0644\u064E\u0627(?:\u0639\u0652\u0644|\u0634\u0652\u0642|\u062A\u0652\u0642)\u064E)\u064A(?![\u064B-\u0652])/g, "$1\u0649"); // surahs 87 and 92
