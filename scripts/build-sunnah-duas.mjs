#!/usr/bin/env node
/**
 * Writes src/data/adhkar/sunnah-duas.json, the duas of the Prophet ﷺ shown by the Chrome extension: node scripts/build-sunnah-duas.mjs.
 * Each is cut, letter for letter, from its hadith in fawazahmed0/hadith-api (The Unlicense), the source of the site's own
 * hadith books. Only sahih: Bukhari, Muslim, or a hadith that every grader in the data calls sahih; anything else stops the build.
 */
import { writeFileSync } from "node:fs";

/** Hadith numbers as the site has them (/hadith/muslim/6903). */
const PICKS = {
  bukhari: [744, 6316, 6326, 6346, 6357, 6367, 6369, 6370, 6389, 6399],
  muslim: [1084, 1090, 6850, 6895, 6899, 6903, 6904, 6906, 6912, 6944],
  abudawud: [1522], // not 1510: its wording keeps a narrator's doubt ("أو")
  tirmidhi: [3591],
};
const SAHIH = /^(Isnaad )?Sahih\b/;
const bare = (s) => s.replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا");
const OPENING = /^(اللهم|رب|لا اله الا الله)$/;

/** The dua inside the hadith: from its first word in a quotation ("say: O Allah…" loses the "say") to the closing quote. */
function duaIn(text) {
  for (const [, quote] of text.replace(/[\u200e\u200f]/g, "").matchAll(/"([^"]+)"/g)) {
    const words = quote.trim().split(/\s+/);
    const from = words.findIndex((w, i) => OPENING.test(bare(w)) || (bare(w) === "لا" && bare(words.slice(i, i + 4).join(" ")) === "لا اله الا الله"));
    if (from >= 0) return words.slice(from).join(" ").replace(/[\s.،]+$/, "");
  }
  throw new Error(`no dua found in: ${text.slice(0, 80)}`);
}

const duas = [];
for (const [book, numbers] of Object.entries(PICKS)) {
  const res = await fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${book}.min.json`);
  if (!res.ok) throw new Error(`${book}: ${res.status}`);
  const { hadiths } = await res.json();
  for (const number of numbers) {
    const h = hadiths.find((x) => x.hadithnumber === number);
    const collection = book === "bukhari" || book === "muslim";
    if (!collection && !(h.grades.length && h.grades.every((g) => SAHIH.test(g.grade)))) throw new Error(`${book} ${number} is not sahih for every grader`);
    // Muslim is cited by its usual numbering (2720), which isn't the one in the site's addresses (6903).
    duas.push({ id: `${book}-${number}`, book, number, cite: Math.floor(h.arabicnumber), text: duaIn(h.text), graders: collection ? [] : h.grades.map((g) => g.name) });
  }
}
if (new Set(duas.map((d) => d.text)).size !== duas.length) throw new Error("the same dua twice");
writeFileSync(new URL("../src/data/adhkar/sunnah-duas.json", import.meta.url), `${JSON.stringify(duas, null, 2)}\n`);
console.log(`${duas.length} duas → src/data/adhkar/sunnah-duas.json`);
