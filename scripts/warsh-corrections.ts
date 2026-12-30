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
 *
 * A third check, word by word, was made with the mushaf of the Ministry of Awqaf of Morocco (almoshaf-almohammadi.ma), typed
 * on its own system: letters, vowels, tanween, shadda, sukun, madd, imala and the signs of the joining alef. It writes 2:71
 * with the hamza and its sukun, and every other word as here. It showed 43:58, whose tanween no version of the Complex's
 * Warsh has in its text: their font draws it by itself, so only a copy of the ayah lacked it. (In 17:7 their font draws the
 * small waw in the same way; the text is left as the font needs it.)
 *
 * The same check settled twelve pause signs that the Complex moved in 2026: the Moroccan mushaf has every one as the new
 * edition does. Four more (7:122, 26:46, 39:46, 42:15) differ from it in every edition of the Complex's Warsh. They follow
 * the list of pauses these signs come from, al-Habti's (Taqyid waqf al-Quran al-karim, ed. al-Hasan Wakkak, 1991, pages
 * 222, 256, 274 and 278), which the Moroccan mushaf agrees with, as does the text itself where the phrase comes again.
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
  [43, 58, "\u062F\u064E\u0644\u0627\u064E", "\u062F\u064E\u0644\u0627\u064E\u06E2", "the tanween is missing, as in the Complex's Qalun and Hafs"],
  // Pause signs: the Complex's edition of 2026 and the Moroccan mushaf both have them so, against the older printing.
  [4, 115, "\u0628\u0650\u0647\u0650\u06E6\u0020\u0648\u064E\u064A\u064E", "\u0628\u0650\u0647\u0650\u06E6\u06D6\u0020\u0648\u064E\u064A\u064E", "a pause sign is missing"],
  [6, 4, "\u0627\u064E\u06EC\u0644\u0644\u0651\u064E\u0647\u064F\u0020\u0641\u0650\u06D2", "\u0627\u064E\u06EC\u0644\u0644\u0651\u064E\u0647\u064F\u06D6\u0020\u0641\u0650\u06D2", "a pause sign is missing"],
  [7, 42, "\u0644\u0650\u0647\u064E\u0670\u0630\u064E\u0627\u0020\u0648\u064E\u0645\u064E", "\u0644\u0650\u0647\u064E\u0670\u0630\u064E\u0627\u06D6\u0020\u0648\u064E\u0645\u064E", "a pause sign is missing"],
  [9, 118, "\u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650\u0645\u064F\u06E5\u0653\u06D6\u0020\u0625\u0650\u0646\u0651", "\u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650\u0645\u064F\u06E5\u0653\u0020\u0625\u0650\u0646\u0651", "a pause sign to remove"],
  [10, 71, "\u062A\u064F\u0646\u0638\u0650\u0631\u064F\u0648\u0646\u0650", "\u062A\u064F\u0646\u0638\u0650\u0631\u064F\u0648\u0646\u0650\u06D6", "a pause sign is missing"],
  [11, 2, "\u0627\u064E\u06EC\u0644\u0644\u0651\u064E\u0647\u064E\u06D6\u0020\u0625\u0650\u0646\u0651", "\u0627\u064E\u06EC\u0644\u0644\u0651\u064E\u0647\u064E\u0020\u0625\u0650\u0646\u0651", "a pause sign to remove"],
  [17, 54, "\u0628\u0650\u0643\u064F\u0645\u064F\u06E5\u0653\u06D6\u0020\u0625\u0650\u0646\u0652", "\u0628\u0650\u0643\u064F\u0645\u064F\u06E5\u0653\u0020\u0625\u0650\u0646\u0652", "a pause sign to remove"],
  [22, 12, "\u0627\u064F\u06EC\u0644\u0652\u0628\u064E\u0639\u0650\u064A\u062F\u064F\u06D6", "\u0627\u064F\u06EC\u0644\u0652\u0628\u064E\u0639\u0650\u064A\u062F\u064F", "a pause sign to remove"],
  [37, 75, "\u0646\u064F\u0648\u062D\u065E\u0020\u0641\u064E\u0644\u064E", "\u0646\u064F\u0648\u062D\u065E\u06D6\u0020\u0641\u064E\u0644\u064E", "a pause sign is missing"],
  [43, 65, "\u064A\u064E\u0648\u0652\u0645\u064D\u06D6\u0020\u0627\u064E\u0644\u0650", "\u064A\u064E\u0648\u0652\u0645\u064D\u0020\u0627\u064E\u0644\u0650", "a pause sign to remove"],
  [73, 16, "\u0634\u0650\u064A\u0628\u0627\u064B\u06D6\u0020\u0627\u0650\u06EC\u0644", "\u0634\u0650\u064A\u0628\u0627\u064B\u0020\u0627\u0650\u06EC\u0644", "a pause sign to remove"],
  [80, 3, "\u064A\u064F\u062F\u0652\u0631\u0650\u064A\u0643\u064E\u0020\u0644\u064E\u0639\u064E", "\u064A\u064F\u062F\u0652\u0631\u0650\u064A\u0643\u064E\u06D6\u0020\u0644\u064E\u0639\u064E", "a pause sign is missing"],
  // As al-Habti's own list and the Moroccan mushaf have them.
  [42, 15, "\u064A\u064F\u062F\u0652\u0631\u0650\u064A\u0643\u064E\u0020\u0644", "\u064A\u064F\u062F\u0652\u0631\u0650\u064A\u0643\u064E\u06D6\u0020\u0644", "a pause sign is missing"],
  [39, 46, "\u0641\u0650\u062A\u0652\u0646\u064E\u0629\u065E\u0020\u0648", "\u0641\u0650\u062A\u0652\u0646\u064E\u0629\u065E\u06D6\u0020\u0648", "a pause sign is missing"],
  [26, 46, "\u0627\u0650\u06EC\u0644\u0652\u0639\u064E\u0670\u0644\u064E\u0645\u0650\u064A\u0646\u064E\u06D6", "\u0627\u0650\u06EC\u0644\u0652\u0639\u064E\u0670\u0644\u064E\u0645\u0650\u064A\u0646\u064E", "a pause sign to remove"],
  [7, 122, "\u0623\u064E\u0647\u0652\u0644\u064E\u0647\u064E\u0627\u06D6\u0020\u0641", "\u0623\u064E\u0647\u0652\u0644\u064E\u0647\u064E\u0627\u0020\u0641", "a pause sign to remove"],
];
