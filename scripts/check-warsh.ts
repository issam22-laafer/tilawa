#!/usr/bin/env -S node --experimental-strip-types
/** Self-check of the text of Warsh (scripts/build-warsh-data.ts): unaltered, whole, and every Hafs ayah has its place in it. */
import assert from "node:assert/strict";
import { normalizeArabic } from "../src/lib/arabic-normalize.ts";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { warshAt, warshGroup, warshToCopy, warshDrawn, warshWritten } from "../src/lib/warsh-place.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), "utf8"));
const { basmala, surahs } = read("warsh-10b.json") as { basmala: string; surahs: [string, number, number, number, number][][] };
const chapters = read("chapters.json") as { id: number; verses_count: number }[];

assert.equal(createHash("sha256").update(basmala + surahs.flat().map((v) => v[0]).join("\n")).digest("hex"), "1de9ea5d36354cea16f230163c1156c847e1a764f21e665d7e10b1ca509ef654", "the text was changed");
assert.equal(surahs.length, 114);
assert.equal(surahs.flat().length, 6214, "the count of Madinah");
// The faults the source had here and there (warsh-corrections.ts) are nowhere in the text.
const text = surahs.flat().map((v) => v[0]);
for (const [what, fault] of [
  ["a word that begins with a letter without its vowel", /(?<![^\s\u00A0])[\u0628-\u063A\u0641-\u0648\u064A](?![\u064B-\u0670\u06D6-\u06ED])/],
  ["a noon with a sukun before a letter it is said into", /\u0646\u0652[\u062A\u062B\u062C\u062F\u0630\u0632-\u0638\u0641\u0642\u0643]/],
  ["a last alef that is not read, without its sign", /\u064F\u0648\u0653?\u0627(?=[\s\u06D6]|$)/],
  ["the sign of a beginning after a waw", /\u0648\u064E\u0627\u064E\u06EC/],
  // Not in "ana": its alef is short before a kasra.
  ["a long alef before a hamza, without its madd", /(?<![\u0623\u0627]\u064E\u0646)\u064E\u0627\u06D6? [\u0623\u0625]/],
] as const)
  assert.deepEqual(text.filter((t) => fault.test(t)), [], what);
// Copied, only the words whose signs the font alone draws are written out: no letter is lost, and nothing else is touched.
const COPIED = "6:20 17:7 19:18 21:72 26:40 27:57 27:69 28:4 28:41 29:28 32:24 36:18 37:36 37:86 41:8 56:50 87:1 87:11 92:15 92:17".split(" ");
const copied = surahs.flatMap((list, s) => list.flatMap(([u], k) => (warshToCopy(u) === u ? [] : [`${s + 1}:${k + 1}`])));
assert.deepEqual(copied, COPIED, "the ayahs written out to be copied");
// Shown with some signs moved to where print has them, and back as it was when copied: none is missed, and nothing else moves.
const shown = text.map(warshDrawn);
const count = (sign: RegExp) => shown.join(" ").match(sign)?.length ?? 0;
assert.deepEqual([/\u2022/g, /\u2380/g, /\u2381/g, /\u2382/g, /\u2383/g, /\u2384/g, /\u2385/g, /\u2386/g, /\u2387/g].map(count), [1, 27, 28, 27, 3, 4, 5, 2, 1], "the signs of our own");
assert.equal(count(/\u200C/g), text.join(" ").match(/\u0644\u0651?\u064E\u0627\u0653/g)!.length, "every lam-alef with a madd");
assert.ok(text.every((u, i) => !/[\u2022\u2380-\u2387\u200C]/.test(u) && warshWritten(shown[i]) === u && warshToCopy(shown[i]) === warshToCopy(u)), "copied as it is written");
const letters = (x: string) => normalizeArabic(x).replace(/ء/g, "");
assert.ok(text.every((u, i) => letters(shown[i]) === letters(u)), "a search finds the same letters");
let page = 1;
for (const [i, list] of surahs.entries()) {
  const verses = list.map(([, p, juz, from, to], k) => ({ ayah: k + 1, page: p, juz, from, to }));
  const count = chapters[i].verses_count;
  assert.equal(verses.at(-1)!.to, count, `surah ${i + 1}: reaches the end`);
  for (const v of verses) {
    assert.ok(v.page >= page && v.page <= 604 && v.juz <= 30, `${i + 1}:${v.ayah}: pages in order`);
    page = v.page;
  }
  for (let a = 1; a <= count; a++) {
    const v = warshAt(verses, a);
    assert.ok(v.to >= a && (v.from <= a || (i === 0 && a === 1)), `${i + 1}:${a} has its place`);
  }
}
const at = (s: number, a: number) => warshAt(surahs[s - 1].map(([, , , from, to], k) => ({ ayah: k + 1, from, to })), a).ayah;
assert.deepEqual([at(1, 2), at(1, 7), at(2, 2), at(2, 255), at(2, 286), at(18, 110), at(112, 4)], [1, 6, 1, 253, 285, 105, 4]);
// Going through the tafsir by "next" meets every ayah of both counts, and never stands still.
for (const list of surahs) {
  const verses = list.map(([, , , from, to], k) => ({ ayah: k + 1, from, to }));
  const last = verses.at(-1)!.to;
  const hafs = new Set<number>(), warsh = new Set<number>();
  for (let a = 1; a <= last; ) {
    const g = warshGroup(verses, a);
    assert.ok(g.to >= a);
    for (let x = g.from; x <= g.to; x++) hafs.add(x);
    g.list.forEach((v) => warsh.add(v.ayah));
    a = g.to + 1;
  }
  assert.equal(warsh.size, verses.length);
  assert.equal(hafs.size, last - verses[0].from + 1);
}
// The ayahs inside the morning and evening adhkar are those of the mushaf, letter for letter.
const adhkar = JSON.parse(readFileSync(new URL("../src/data/adhkar/morning-evening.json", import.meta.url), "utf8")) as { order: number; content: string }[];
const plain = (t: string) => t.replace(/[\u06D6-\u06DE\u06E9\u0640*\u060C]/g, " ").replace(/\s+/g, "");
const mushaf = (s: number, from: number, to: number) =>
  plain((read(`quran/${String(s).padStart(3, "0")}.json`).verses as { u: string }[]).slice(from - 1, to).map((v) => v.u).join(" "));
for (const [order, s, from, to] of [[2, 2, 255, 255], [3, 2, 285, 286], [4, 112, 1, 4], [5, 113, 1, 5], [6, 114, 1, 6]]) {
  const content = adhkar.find((x) => x.order === order)!.content;
  assert.equal(plain(/\uFD3F(.*)\uFD3E|\uFD3E(.*)\uFD3F/.exec(content)?.slice(1).find(Boolean) ?? content), mushaf(s, from, to), `dhikr ${order}: the words of the mushaf`);
}
console.log("warsh ok: 6214 ayahs, all 6236 of Hafs found in them");
