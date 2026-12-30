#!/usr/bin/env -S node --experimental-strip-types
/**
 * Builds public/data/quran-hafs/NNN.json: the King Fahd Complex's own text of Hafs, untouched, as a list of words for each ayah.
 * Its font (public/fonts/uthmanic-hafs-v18.woff2) is made for that text and no other: the sukun, the tanween and the
 * silent letters are written with other characters than in `u`. The mushaf by pages is set in it. Run after build-quran-data.ts; check-hafs.ts compares the two.
 *
 *   node --experimental-strip-types scripts/build-hafs-data.ts [folder with the answers, N.json]
 *
 * Source: quran.com API v4 (text_qpc_hafs of each word).
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { splitWords } from "../src/lib/quran-words.ts";

type Answer = { verses: { verse_number: number; text_qpc_hafs: string; words: { char_type_name: string; text_qpc_hafs: string }[] }[] };
const cache = process.argv[2];

async function get(surah: number): Promise<Answer> {
  const file = cache && join(cache, `${surah}.json`);
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as Answer;
  const res = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${surah}?words=true&word_fields=text_qpc_hafs&fields=text_qpc_hafs&per_page=300`);
  assert.ok(res.ok, `surah ${surah}: HTTP ${res.status}`);
  return (await res.json()) as Answer;
}

mkdirSync(new URL("../public/data/quran-hafs/", import.meta.url), { recursive: true });
let total = 0;
for (let surah = 1; surah <= 114; surah++) {
  const file = `${String(surah).padStart(3, "0")}.json`;
  const data = JSON.parse(readFileSync(new URL(`../public/data/quran/${file}`, import.meta.url), "utf8")) as { verses: { n: number; u: string; w?: string[] }[] };
  const { verses } = await get(surah);
  assert.equal(verses.length, data.verses.length, `surah ${surah}: ayahs`);
  const out = data.verses.map((v, i) => {
    assert.equal(verses[i].verse_number, v.n);
    const words = verses[i].words.filter((w) => w.char_type_name === "word").map((w) => w.text_qpc_hafs);
    assert.equal(words.length, (v.w ?? splitWords(v.u)).length, `${surah}:${v.n}: words`);
    // The words are the ayah, whole: only its number is left out.
    const plain = (s: string) => s.replace(/[\s\u00A0\u0660-\u0669]+/g, "");
    assert.equal(plain(words.join("")), plain(verses[i].text_qpc_hafs), `${surah}:${v.n}: text`);
    total++;
    return words;
  });
  writeFileSync(new URL(`../public/data/quran-hafs/${file}`, import.meta.url), JSON.stringify(out));
}
assert.equal(total, 6236);
console.log("✓ 6236 ayahs");
