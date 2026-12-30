/**
 * The two texts of Hafs say the same, word for word: `u` of public/data/quran (Unicode, for every font) and `q`, that of
 * public/data/quran-hafs (the King Fahd Complex's, only for its own font). They write some signs with other characters; once those are brought
 * together, what is left is known and counted: any other difference is a mistake in one of them.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { splitWords } from "../src/lib/quran-words.ts";

/** Pause marks (the two follow different printings), the signs of a hizb and of a sajdah, and direction marks. */
const APART = /[\u06D6-\u06DB\u06DE\u06E9\u200F\s\u0640]/g;
/** Sukun, silent letter and the open tanween, as `q` writes them. */
const SIGNS: Record<string, string> = { "\u06E1": "\u0652", "\u0652": "\u06DF", "\u0657": "\u064B", "\u065E": "\u064C", "\u0656": "\u064D" };
const sorted = (s: string) => s.replace(/[\u064B-\u0655\u0670\u06D6-\u06ED]+/g, (m) => [...m].sort().join(""));
const same = (s: string) =>
  sorted(
    s
      .replace(/\u0622/g, "\u0627\u0653")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u064A\u0655/g, "\u0626")
      .replace(/\u0648\u0655/g, "\u0624")
      // Before a small meem the tanween is written as one vowel; over the line of a sajdah there is a bar.
      .replace(/\u064B(?=\u06E2)/g, "\u064E")
      .replace(/\u064C(?=\u06E2)/g, "\u064F")
      .replace(/\u064D(?=\u06ED)/g, "\u0650")
      .replace(/\u06E4/g, "")
      // The hamza and madd of "al-akhirah".
      .replace(/\u0654\u064E\u0627|\u0623\u0653/g, "\u0621\u0627"),
  );
const fromQ = (s: string) => same(s.replace(APART, "").replace(/[\u06E1\u0652\u0657\u065E\u0656]/g, (c) => SIGNS[c]));
const fromU = (s: string) => same(s.replace(APART, ""));

/**
 * Where they do differ, `q` is the printed mushaf: a hamza or a small sign written another way, or a small
 * meem that `u` keeps after an open tanween. (17:7: the font itself draws the small waw and its madd.)
 */
const KNOWN = ["2:72", "12:11", "17:7", "52:37"];

let words = 0;
const found = new Map<string, string>();
for (let surah = 1; surah <= 114; surah++) {
  const read = (folder: string) => JSON.parse(readFileSync(new URL(`../public/data/${folder}/${String(surah).padStart(3, "0")}.json`, import.meta.url), "utf8"));
  const { verses } = read("quran") as { verses: { n: number; u: string; w?: string[] }[] };
  const complex = read("quran-hafs") as string[][];
  assert.equal(complex.length, verses.length, `surah ${surah}: its ayahs`);
  for (const v of verses) {
    const u = v.w ?? splitWords(v.u);
    const q = complex[v.n - 1];
    assert.equal(q.length, u.length, `${surah}:${v.n}: its words`);
    u.forEach((word, i) => {
      words++;
      if (fromU(word) !== fromQ(q[i])) found.set(`${surah}:${v.n}`, `${found.get(`${surah}:${v.n}`) ?? ""} ${word} / ${q[i]}`);
    });
  }
}
assert.deepEqual([...found].filter(([k]) => !KNOWN.includes(k)), [], "a word that is not the same in both");
assert.deepEqual(KNOWN.filter((k) => !found.has(k)), [], "listed, but the same in both");
console.log(`✓ hafs: ${words} words of the King Fahd Complex's text, the same as the Unicode one (${found.size} ayahs written another way)`);
