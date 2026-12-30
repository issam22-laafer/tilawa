#!/usr/bin/env -S node --experimental-strip-types
/**
 * Builds public/data/warsh-10b.json: the text in the riwayah of Warsh 'an Nafi', with the corrections of
 * warsh-corrections.ts and nothing else changed, and where each of its ayahs
 * stands in the Hafs numbering that the rest of the site uses (links, bookmarks, tafsir).
 *
 *   node --experimental-strip-types scripts/build-warsh-data.ts <warshData_v10.json>
 *
 * Source: King Fahd Glorious Quran Printing Complex, "UthmanicWarsh" data version 10 (the font in public/fonts is made for it),
 * from github.com/thetruetruth/quran-data-kfgqpc (warsh/data/warshData_v10.json).
 * The service worker keeps the file for good: when the text changes, so must its name (src/lib/warsh.ts).
 */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { splitWords } from "../src/lib/quran-words.ts";
import { CORRECTIONS } from "./warsh-corrections.ts";

interface Source {
  sura_no: number;
  aya_no: number;
  page: string;
  jozz: number;
  aya_text: string;
}
const source = JSON.parse(readFileSync(process.argv[2], "utf8")) as Source[];
const hafs = (s: number) => (JSON.parse(readFileSync(new URL(`../public/data/quran/${String(s).padStart(3, "0")}.json`, import.meta.url), "utf8")) as { verses: { u: string }[] }).verses;

/** The letters two riwayat share: no marks, no alef or hamza, one form of each letter. */
const bare = (w: string) =>
  w
    .replace(/[ىےئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/[^ب-غف-ي]/g, "");
const likeness = (a: string, b: string) => {
  if (a === b) return 1;
  let same = 0;
  let j = 0;
  for (const c of a) {
    const at = b.indexOf(c, j);
    if (at >= 0) {
      same++;
      j = at + 1;
    }
  }
  return (2 * same) / (a.length + b.length || 1);
};

/** For each word of `a`, the word of `b` it stands for, or -1: the alignment that keeps the most letters. */
function align(a: string[], b: string[]) {
  const BAND = 40;
  const width = 2 * BAND + 1;
  const score = new Float32Array((a.length + 1) * width).fill(-Infinity);
  const from = new Uint8Array((a.length + 1) * width);
  const at = (i: number, j: number) => {
    const k = j - Math.round((i * b.length) / a.length) + BAND;
    return k < 0 || k >= width || j < 0 || j > b.length ? -1 : i * width + k;
  };
  const get = (i: number, j: number) => (i < 0 || at(i, j) < 0 ? -Infinity : score[at(i, j)]);
  for (let i = 0; i <= a.length; i++)
    for (let j = 0; j <= b.length; j++) {
      const c = at(i, j);
      if (c < 0) continue;
      if (!i && !j) {
        score[c] = 0;
        continue;
      }
      const options = [i && j ? get(i - 1, j - 1) + likeness(a[i - 1], b[j - 1]) - 0.3 : -Infinity, get(i - 1, j) - 0.2, get(i, j - 1) - 0.2];
      const best = options.indexOf(Math.max(...options));
      score[c] = options[best];
      from[c] = best;
    }
  const out = new Array<number>(a.length).fill(-1);
  for (let i = a.length, j = b.length; i || j; ) {
    const step = from[at(i, j)];
    if (step === 0) out[--i] = --j;
    else if (step === 1) i--;
    else j--;
  }
  return out;
}

const surahs: { u: string; p: number; j: number; from: number; to: number }[][] = [];
let words = 0;
let matched = 0;
for (let s = 1; s <= 114; s++) {
  const mine = source.filter((x) => x.sura_no === s);
  assert.deepEqual(mine.map((x) => x.aya_no), mine.map((_, i) => i + 1), `surah ${s}: ayahs in order`);
  // The number at the end of each ayah is written by the reader; everything else stays as it is.
  const texts = mine.map((x) => {
    const m = /^(.*[^\s٠-٩])\s*([٠-٩]+)\s*$/su.exec(x.aya_text.replace(/\u200f/g, ""));
    assert.ok(m, `${s}:${x.aya_no}: ends with its number`);
    assert.equal(Number([...m[2]].map((d) => d.charCodeAt(0) - 0x660).join("")), x.aya_no, `${s}:${x.aya_no}: its own number`);
    // Four ayahs that run on to the next page have two spaces there.
    let text = m[1].trim().replace(/ {2,}/g, " ");
    for (const [surah, ayah, source, corrected] of CORRECTIONS) {
      if (surah !== s || ayah !== x.aya_no) continue;
      assert.equal(text.split(source).length, 2, `${s}:${ayah}: the fault is there once`);
      text = text.replace(source, corrected);
    }
    return text;
  });
  const hers = hafs(s).flatMap((v, i) => splitWords(v.u).map((w) => ({ w: bare(w), ayah: i + 1 })));
  const ours = texts.flatMap((u, i) => u.split(/\s+/).filter((w) => /[\u0621-\u064a]/.test(w)).map((w) => ({ w: bare(w), ayah: i })));
  const to = align(ours.map((x) => x.w), hers.map((x) => x.w));
  words += ours.length;
  matched += to.filter((k) => k >= 0).length;
  let last = 1;
  surahs.push(
    mine.map((x, i) => {
      const places = to.filter((k, w) => ours[w].ayah === i && k >= 0).map((k) => hers[k].ayah);
      assert.ok(places.length, `${s}:${i + 1}: found in Hafs`);
      const from = places[0];
      const end = places.at(-1)!;
      assert.ok(from >= last && end >= from && from - last <= 1, `${s}:${i + 1}: in order (${last} → ${from}–${end})`);
      last = end;
      return { u: texts[i], p: Number(String(x.page).split("-")[0]), j: x.jozz, from, to: end };
    }),
  );
  assert.equal(last, hafs(s).length, `surah ${s}: reaches its last ayah`);
}
assert.equal(surahs.flat().length, 6214, "the count of Madinah, as in the mushaf of Warsh");
// Written above each surah but at-Tawbah: the words of an-Naml 30 (28 here), where the mushaf itself spells it out.
const naml = surahs[26].find((v) => v.from === 30)!.u.split(" ");
const basmala = naml.slice(naml.findIndex((w) => bare(w) === "بسم")).slice(0, 4).join(" ").replace(/[\u06d6-\u06dc]$/, "");
assert.deepEqual(basmala.split(" ").map(bare).length, 4);

writeFileSync(new URL("../public/data/warsh-10b.json", import.meta.url), JSON.stringify({ basmala, surahs: surahs.map((list) => list.map((v) => [v.u, v.p, v.j, v.from, v.to])) }));
console.log(`6214 ayahs, ${matched} of ${words} words found in Hafs; basmala: ${basmala}`);
const spread = surahs.flat().filter((v) => v.to > v.from).length;
console.log(`${spread} ayahs hold more than one of Hafs, ${surahs.map((l) => l.filter((v, i) => i && v.from === l[i - 1].to).length).reduce((a, b) => a + b)} share one with the ayah before`);
