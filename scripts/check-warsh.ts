#!/usr/bin/env -S node --experimental-strip-types
/** Self-check of the text of Warsh (scripts/build-warsh-data.ts): unaltered, whole, and every Hafs ayah has its place in it. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { warshAt, warshGroup } from "../src/lib/warsh-place.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), "utf8"));
const { basmala, surahs } = read("warsh-10.json") as { basmala: string; surahs: [string, number, number, number, number][][] };
const chapters = read("chapters.json") as { id: number; verses_count: number }[];

assert.equal(createHash("sha256").update(basmala + surahs.flat().map((v) => v[0]).join("\n")).digest("hex"), "767f66df6fa1c6365272bc436313f6f39e40824fbee42798ee7f39b289599282", "the text was changed");
assert.equal(surahs.length, 114);
assert.equal(surahs.flat().length, 6214, "the count of Madinah");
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
console.log("warsh ok: 6214 ayahs, all 6236 of Hafs found in them");
