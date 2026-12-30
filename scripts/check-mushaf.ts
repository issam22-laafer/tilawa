/** The lines of the mushaf pages (scripts/build-mushaf-lines.ts, build-warsh-lines.ts) still hold exactly the words of the bundled texts. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { splitWords } from "../src/lib/quran-words.ts";

const data = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), "utf8"));
const pages = data("mushaf-lines.json") as number[][];
const counts = new Array<number>(604).fill(0);
const chapters = data("chapters.json") as { id: number; bismillah_pre: boolean }[];
for (const { id } of chapters)
  for (const v of data(`quran/${String(id).padStart(3, "0")}.json`).verses as { u: string; p: number; pb?: [number, number][]; w?: string[] }[]) {
    const words = (v.w ?? splitWords(v.u)).length;
    const breaks = new Map(v.pb ?? []);
    let page = v.p;
    for (let i = 0; i < words; i++) counts[(page = breaks.get(i) ?? page) - 1]++;
    counts[page - 1]++; // the number of the ayah
  }
assert.equal(pages.length, 604);
pages.forEach((lines, i) => {
  assert.equal(lines.reduce((sum, n) => sum + Math.max(0, n), 0), counts[i], `page ${i + 1}: its words`);
  assert.equal(lines.length, i < 2 ? 8 : 15, `page ${i + 1}: its lines`);
});
const titles = pages.flat().filter((n) => n < 0);
assert.deepEqual(titles, chapters.map((c) => -c.id), "each surah's title once, in order");
const flat = pages.flat();
for (const c of chapters) assert.equal(flat[flat.indexOf(-c.id) + 1] === 0, c.bismillah_pre, `surah ${c.id}: basmala under its title`);
assert.deepEqual(pages[253].slice(5, 7), [9, 13], "page 254: a word on the line it is printed on");

// Warsh: every word and number once, in order, and each ayah begins on the page the text gives it.
const warsh = data("mushaf-lines-warsh.json") as number[][];
const { surahs } = data("warsh-10b.json") as { surahs: [string, number][][] };
const order = surahs.flatMap((list, s) => list.flatMap(([text, page], a) => Array.from({ length: text.split(" ").length + 1 }, (_, k) => ({ key: `${s + 1}:${a + 1}`, page: k ? 0 : page, first: !a && !k ? s + 1 : 0 }))));
assert.equal(warsh.length, 604);
let word = 0;
const crossing: string[] = [];
warsh.forEach((lines, i) => {
  assert.equal(lines.length, i < 2 ? 8 : 15, `Warsh, page ${i + 1}: its lines`);
  if (word && !order[word].page) crossing.push(order[word].key);
  let title = 0;
  for (const n of lines) {
    if (n < 0) title = -n;
    if (n <= 0) continue;
    if (title) assert.equal(order[word].first, title, `Warsh, page ${i + 1}: the surah under its title`);
    title = 0;
    for (const w of order.slice(word, word + n)) assert.ok(!w.page || w.page === i + 1, `Warsh ${w.key}: on its page`);
    word += n;
  }
});
assert.equal(word, order.length, "Warsh: every word on a line");
assert.deepEqual(crossing, ["4:44", "20:86", "24:36", "24:42"], "Warsh: the ayahs that go on to the next page");
assert.deepEqual(warsh.flat().filter((n) => n < 0), chapters.map((c) => -c.id), "Warsh: each surah's title once, in order");
assert.equal(warsh.flat().filter((n) => n === 0).length, 113, "Warsh: a basmala for all but one");
console.log("✓ mushaf: 604 pages in Hafs and in Warsh, 114 titles, every word on its line");
