/** What a printed mushaf marks in the text: the sajdahs, the saktahs and the words a line is drawn over. */

/** The sign of a sajdah stands apart from the word before it, also where the text writes them together. */
export const signApart = (text: string) => text.replace(/(\S)۩/, "$1 ۩");
export const isSajda = (text: string) => text.includes("۩");
/** A pause without a breath: a small seen, but for the one over a sad, which says how that letter is read. */
export const isSakta = (text: string) => /(?<!\u0635[\u064B-\u065F\u06E1]?)\u06DC/.test(text);

/**
 * The words a sajdah is for, which the mushaf of Madinah draws a line over (U+06E4 in the text of the King Fahd
 * Complex): their positions in each ayah of Hafs. The text of Warsh marks no words, only the sajdah.
 */
const SAJDA_WORDS: Record<string, number[]> = {
  "7:206": [11],
  "13:15": [1, 2],
  "16:49": [1, 2],
  "17:107": [16, 17, 18],
  "19:58": [27, 28],
  "22:18": [5, 6],
  "22:77": [5],
  "25:60": [4],
  "27:25": [1, 2],
  "32:15": [8, 9],
  "38:24": [30, 31],
  "41:37": [12, 13],
  "53:62": [1, 2],
  "84:21": [6],
  "96:19": [4],
};
const NONE: number[] = [];
export const sajdaWords = (key: string) => SAJDA_WORDS[key] ?? NONE;
