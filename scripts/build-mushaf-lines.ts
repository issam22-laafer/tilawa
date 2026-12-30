#!/usr/bin/env -S node --experimental-strip-types
/**
 * Builds public/data/mushaf-lines.json: how the words of public/data/quran are set in lines on the 604 pages of the
 * printed Madinah mushaf (15 lines a page). It holds no text, only counts. Fails loudly if anything does not add up.
 *
 *   node --experimental-strip-types scripts/build-mushaf-lines.ts [folder to keep the answers in]
 *
 * One list per page, one number per line: n > 0 = the next n words (the ayah number counts as a word),
 * -s = the title of surah s, 0 = the basmala.
 * Source: quran.com API v4 (line_v2, v2_page of each word): the newer Madinah edition,
 * the one whose page numbers build-quran-data.ts gives.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { splitWords } from "../src/lib/quran-words.ts";

type Page = [key: string, words: [kind: string, page: number, line: number][]][];
const cache = process.argv[2];
if (cache) mkdirSync(cache, { recursive: true });

async function page(p: number): Promise<Page> {
  const file = cache && join(cache, `p${p}.json`);
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as Page;
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`https://api.quran.com/api/v4/verses/by_page/${p}?words=true&word_fields=v2_page,line_v2&per_page=50`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as { verses: { verse_key: string; words: { char_type_name: string; v2_page: number; line_v2: number }[] }[] };
      const out: Page = d.verses.map((v) => [v.verse_key, v.words.map((w) => [w.char_type_name[0], w.v2_page, w.line_v2])]);
      if (file) writeFileSync(file, JSON.stringify(out));
      return out;
    } catch (e) {
      if (i > 4) throw e;
      await new Promise((r) => setTimeout(r, 800 * i));
    }
  }
}

const data = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), "utf8"));
const chapters = data("chapters.json") as { id: number; bismillah_pre: boolean }[];

// Where each word stands, by ayah. A page's answer can repeat an ayah that crosses into it: same places.
const places = new Map<string, [number, number][]>();
let next = 1;
const worker = async () => {
  while (next <= 604) for (const [key, words] of await page(next++)) places.set(key, words.map(([, p, l]) => [p, l]));
};
await Promise.all(Array.from({ length: 8 }, worker));
assert.equal(places.size, 6236, "every ayah");

const lines = Array.from({ length: 604 }, () => new Map<number, number>());
const put = (p: number, l: number, what: number) => {
  assert.ok(l >= 1 && l <= 15 && !lines[p - 1].has(l), `page ${p} line ${l} is free`);
  lines[p - 1].set(l, what);
};
let before = [1, 0];
for (const c of chapters) {
  const { verses } = data(`quran/${String(c.id).padStart(3, "0")}.json`) as { verses: { n: number; u: string; p: number; pb?: [number, number][]; w?: string[] }[] };
  // The title and the basmala are on the lines just above the first ayah, or at the foot of the page before.
  const [p, l] = places.get(`${c.id}:1`)![0];
  const above = c.bismillah_pre ? [-c.id, 0] : [-c.id];
  above.reverse().forEach((what, i) => {
    const at = l - 1 - i;
    if (at >= 1) put(p, at, what);
    else put(p - 1, 15 + at, what);
  });
  for (const v of verses) {
    const at = places.get(`${c.id}:${v.n}`)!;
    // Our own words, on our own pages: exactly the same count and pages.
    const words = v.w ?? splitWords(v.u);
    assert.equal(at.length, words.length + 1, `${c.id}:${v.n}: words`);
    const breaks = new Map(v.pb ?? []);
    let mine = v.p;
    at.forEach(([pg, ln], i) => {
      mine = breaks.get(i) ?? mine;
      assert.equal(pg, mine, `${c.id}:${v.n}: page of word ${i + 1}`);
      assert.ok(pg > before[0] || (pg === before[0] && ln >= before[1]), `${c.id}:${v.n}: in order`);
      before = [pg, ln];
      const n = lines[pg - 1].get(ln) ?? 0;
      assert.ok(n > 0 || !lines[pg - 1].has(ln), `page ${pg} line ${ln}: words on the line of a title`);
      lines[pg - 1].set(ln, n + 1);
    });
  }
}
const out = lines.map((m, i) => {
  const nums = [...m.keys()].sort((a, b) => a - b);
  const last = i < 2 ? nums.length + nums[0] - 1 : 15;
  assert.deepEqual(nums, Array.from({ length: nums.length }, (_, k) => k + nums[0]), `page ${i + 1}: no gap`);
  assert.equal(nums.at(-1), last, `page ${i + 1}: down to its last line`);
  if (i > 1) assert.equal(nums[0], 1, `page ${i + 1}: from its first line`);
  return nums.map((k) => m.get(k)!);
});
// Page 254: the source starts line 7 with the last word of line 6 (ba'dama, 13:37). The printings of 1405 and 1441 H both have
// it on line 6, and only so are both lines as wide as the page.
const [six, seven] = [5, 6];
if (out[253][six] === 8 && out[253][seven] === 14) {
  out[253][six]++;
  out[253][seven]--;
}
writeFileSync(new URL("../public/data/mushaf-lines.json", import.meta.url), JSON.stringify(out));
console.log(`✓ 604 pages, ${out.flat().length} lines, ${out.flat().filter((x) => x < 0).length} titles, ${out.flat().filter((x) => x === 0).length} basmalas`);
