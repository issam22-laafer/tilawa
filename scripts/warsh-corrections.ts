/**
 * Faults of the source file (version 10), each found only where it is written here and never where the same word or rule
 * comes again. [surah, ayah, as in the source, corrected, why], in the count of Warsh; written as code points because
 * editors may reorder the marks.
 *
 * Found on 29 December 2026 by comparing all 77,000 words with the Complex's version 3.0 of 2026 (through
 * github.com/quran-ws/quran-text), which writes every one of them as corrected here. The words were also checked in the
 * Complex's text of Qalun and on the pages of another printed mushaf of Warsh. Nothing else in the text is touched.
 *
 * 2:71 was added after a second check with one more text of Warsh, spelled on its own system (letters, vowels, shadda,
 * sukun and imala of every word: github.com/ShinShinningstonvonShinberg/The-Canonical-Qurans). Version 3.0 also has the
 * sukun but leaves the ra without its vowel, so the word is written as in the Complex's Qalun and Hafs. The other printed
 * mushaf prints it with no hamza at all, another way of reading it.
 */
export const CORRECTIONS: [surah: number, ayah: number, source: string, corrected: string, why: string][] = [
  [3, 60, "\u0641\u0646\u064E", "\u0641\u064E\u0646\u064E", "a vowel is missing"],
  [8, 55, "\u0648\u0623\u064E\u063A", "\u0648\u064E\u0623\u064E\u063A", "a vowel is missing"],
  [18, 31, "\u0648\u062D\u064E\u0633", "\u0648\u064E\u062D\u064E\u0633", "a vowel is missing"],
  [18, 52, "\u0623\u064E\u0646\u0651\u064E\u0647\u0645", "\u0623\u064E\u0646\u0651\u064E\u0647\u064F\u0645", "a vowel is missing"],
  [33, 72, "\u0648\u0623\u064E\u0634", "\u0648\u064E\u0623\u064E\u0634", "a vowel is missing"],
  [58, 10, "\u0648\u0639\u064E\u0644\u064E\u0649", "\u0648\u064E\u0639\u064E\u0644\u064E\u0649", "a vowel is missing"],
  [27, 66, "\u0628\u064F\u0631\u0647", "\u0628\u064F\u0631\u0652\u0647", "a sukun is missing"],
  [19, 88, "\u0644\u0634\u064E\u0641", "\u0644\u0634\u0651\u064E\u0641", "a shadda is missing"],
  [20, 106, "\u0644\u0634\u064E\u0641", "\u0644\u0634\u0651\u064E\u0641", "a shadda is missing"],
  [34, 23, "\u0644\u0634\u064E\u0641", "\u0644\u0634\u0651\u064E\u0641", "a shadda is missing"],
  [6, 70, "\u0645\u0650\u0646\u0652\u0647\u064E\u0627\u06D6", "\u0645\u0650\u0646\u0652\u0647\u064E\u0627\u0653\u06D6", "a madd is missing"],
  [4, 76, "\u0627\u064E\u06EC\u0644\u0635", "\u0627\u064F\u06EC\u0644\u0635", "the vowel of the alef, after a damma"],
  [5, 59, "\u0627\u064E\u06EC\u0644\u0652\u0643\u0650\u062A\u064E\u0670\u0628\u064E\u0020\u0645\u0650\u0646", "\u0627\u064F\u06EC\u0644\u0652\u0643\u0650\u062A\u064E\u0670\u0628\u064E\u0020\u0645\u0650\u0646", "the vowel of the alef, after a damma"],
  [10, 23, "\u0627\u064E\u06EC\u0644\u0652\u062D\u064E\u064A\u064E\u0648\u0670\u0629", "\u0627\u064F\u06EC\u0644\u0652\u062D\u064E\u064A\u064E\u0648\u0670\u0629", "the vowel of the alef, after a damma"],
  [9, 100, "\u0627\u064F\u06EC\u0644\u064E\u0627\u0639", "\u0627\u064E\u06EC\u0644\u064E\u0627\u0639", "the vowel of the alef, after a fatha"],
  [33, 37, "\u0648\u064E\u0627\u064E\u06EC\u0644\u0644\u0651\u064E\u0647\u064F", "\u0648\u064E\u0627\u0644\u0644\u0651\u064E\u0647\u064F", "the sign of a beginning, after a waw"],
  [5, 43, "\u0627\u064F\u0648\u062A\u0650\u064A\u062A\u064F\u0645", "\u0627\u06DF\u0648\u062A\u0650\u064A\u062A\u064F\u0645", "the alef is not read"],
  [7, 1, "\u0627\u064F\u0646\u0632\u0650\u0644", "\u0627\u06DF\u0646\u0632\u0650\u0644", "the alef is not read"],
  [4, 19, "\u062A\u064E\u0631\u0650\u062B\u064F\u0648\u0627", "\u062A\u064E\u0631\u0650\u062B\u064F\u0648\u0627\u0652", "the alef is not read"],
  [7, 153, "\u0627\u0645\u064E\u0646\u064F\u0648\u0653\u0627\u0020\u0625\u0650\u0646\u0651", "\u0627\u0645\u064E\u0646\u064F\u0648\u0653\u0627\u0652\u0020\u0625\u0650\u0646\u0651", "the alef is not read"],
  [8, 32, "\u0639\u0650\u0646\u0652\u062F", "\u0639\u0650\u0646\u062F", "a noon said into the next letter has no sukun"],
  [16, 2, "\u0627\u064E\u0646\u0652\u0630", "\u0627\u064E\u0646\u0630", "a noon said into the next letter has no sukun"],
  [50, 2, "\u0645\u0651\u064F\u0646\u0652\u0630", "\u0645\u0651\u064F\u0646\u0630", "a noon said into the next letter has no sukun"],
  [37, 17, "\u0623\u064E\u0648\u064E\u0020\u0621", "\u0623\u064E\u0648\u064E\u0621", "one word, as in 56:51"],
  [41, 50, "\u0627\u0628\u0650\u062C\u064E\u0627\u0646", "\u0627\u0020\u0628\u0650\u062C\u064E\u0627\u0646", "two words, as in 17:83"],
  [15, 22, "\u0648\u064E\u0623\u064E\u0631", "\u06DE\u00A0\u0648\u064E\u0623\u064E\u0631", "the sign of an eighth of the hizb is missing"],
  [2, 71, "\u0631\u064E\u0670\u0654\u062A", "\u0631\u064E\u0670\u0621\u0652\u062A", "the hamza has no sukun; written as in the Complex's Qalun and Hafs"],
];
