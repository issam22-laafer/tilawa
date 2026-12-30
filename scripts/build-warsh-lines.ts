#!/usr/bin/env -S node --experimental-strip-types
/**
 * Builds public/data/mushaf-lines-warsh.json: how the words of the text of Warsh (public/data/warsh-10b.json) are set in
 * lines on its 604 pages, as in mushaf-lines.json (build-mushaf-lines.ts). It holds no text, only counts, and fails
 * loudly if a single word does not match.
 *
 * Source: the King Fahd Complex's own document of 2026, UthmanicWarsh-v-3.0.docx, which breaks its lines and pages where
 * the printed mushaf does (UthmanicWarsh-v-3.0.zip in github.com/quran-ws/quran-text, sources/kfgqpc; sha256
 * 68e2f1c7a504a8dde797346fd63054c744e073917380f9c56360306b28907e37). Take word/document.xml out of it:
 *
 *   unzip -p UthmanicWarsh-v-3.0.zip UthmanicWarsh-v-3.0.docx > w.docx && unzip -p w.docx word/document.xml > w.xml
 *   node --experimental-strip-types scripts/build-warsh-lines.ts w.xml
 *
 * Its text is written in newer code points than ours, so words are compared by their letters alone.
 */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const xml = readFileSync(process.argv[2], "utf8");
const at = (name: string) => new URL(`../public/data/${name}`, import.meta.url);
const { surahs } = JSON.parse(readFileSync(at("warsh-10b.json"), "utf8")) as { surahs: [string][][] };

// U+0870 to U+0882 are the alef with one of its signs; U+06D1 a small yeh, for us a mark. The lone hamza is left out (2:71 is written otherwise there), and so is a second noon (small in ours, 12:110 and 21:87).
const letters = (w: string) => w.normalize("NFD").replace(/[\u0870-\u0882]/g, "\u0627").replace(/[^\u0622-\u063A\u0641-\u064A\u06D2]/g, "").replace(/\u0626/g, "\u064A").replace(/\u0646+/g, "\u0646");
const want = surahs.flatMap((list, s) => list.flatMap(([text], a) => [...text.split(" ").map((w, k) => ({ surah: s + 1, first: a + k === 0, n: 0, w: letters(w) })), { surah: s + 1, first: false, n: a + 1, w: "" }]));

let text = "";
for (const [all, type, words] of xml.matchAll(/<w:br(?: w:type="(\w+)")?[^>]*\/>|<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<\/w:p>/g)) text += words ?? (type === "page" ? "\f" : all.startsWith("<w:") || all === "</w:p>" ? "\n" : "");

let i = 0;
let titled = 0;
const pages = text.split("\f").map((page, p) => {
  const rows: number[] = [];
  for (const line of page.split("\n")) {
    const tokens = (line.match(/\u06DD[\u0660-\u0669]+|[^\s\u06DD]+/g) ?? []).filter((x) => x[0] === "\u06DD" || letters(x));
    if (!tokens.length) continue;
    const first = letters(tokens[0]);
    // Surah 24 begins with the word "surah" itself: only the first such line is its title.
    if (want[i]?.first && first === "سورة" && titled !== want[i].surah) rows.push(-(titled = want[i].surah));
    else if (want[i]?.first && first === "بسم" && tokens.length === 4) rows.push(0);
    else {
      for (const x of tokens) {
        const mine = want[i++];
        if (x[0] === "\u06DD") assert.equal(Number([...x.slice(1)].map((d) => d.charCodeAt(0) - 0x660).join("")), mine.n, `page ${p + 1}: number of the ayah`);
        else assert.equal(letters(x), mine.w, `page ${p + 1}, surah ${mine.surah}: the same word`);
      }
      rows.push(tokens.length);
    }
  }
  return rows;
});
assert.equal(i, want.length, "every word");
writeFileSync(at("mushaf-lines-warsh.json"), JSON.stringify(pages));
console.log(`✓ ${pages.length} pages, ${pages.flat().length} lines, ${i} words and numbers`);
