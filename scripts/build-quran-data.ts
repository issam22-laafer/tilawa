#!/usr/bin/env -S node --experimental-strip-types
/**
 * One-off build of the bundled Quran data in public/data/. The output is committed, so builds and
 * the app never depend on the network for the mushaf text.
 *
 *   node --experimental-strip-types scripts/build-quran-data.ts
 *
 * Sources: quran.com API v4 (chapters, juzs, verses with words), alquran.cloud (quran-simple-clean
 * for diacritic-free search). The text is never edited. Fails loudly on any validation error.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { splitWords } from "../src/lib/quran-words.ts";

const QURAN_COM = "https://api.quran.com/api/v4";
const ALQURAN = "https://api.alquran.cloud/v1";
const OUT = fileURLToPath(new URL("../public/data/", import.meta.url));
const TOTAL_AYAHS = 6236;
/** Names the API writes with a hamza too many or too few. */
const SPELLING: Record<string, string> = { ابراهيم: "إبراهيم", الانسان: "الإنسان", الإنفطار: "الانفطار", الإنشقاق: "الانشقاق" };

interface Chapter {
  id: number;
  revelation_place: string;
  revelation_order: number;
  bismillah_pre: boolean;
  name_simple: string;
  name_arabic: string;
  verses_count: number;
  pages: [number, number];
}
interface ApiWord {
  position: number;
  char_type_name: string;
  text_uthmani: string;
  page_number: number;
}
interface ApiVerse {
  id: number;
  verse_number: number;
  verse_key: string;
  text_uthmani: string;
  page_number: number;
  juz_number: number;
  hizb_number: number;
  sajdah_number: number | null;
  words: ApiWord[];
}

/** Compact per-ayah record written to public/data/quran/NNN.json. */
interface OutVerse {
  n: number; // verse number
  id: number; // global ayah number 1..6236
  u: string; // text_uthmani, untouched (trimmed)
  p: number; // page of the first word
  j: number; // juz
  h: number; // hizb
  s?: number; // sajdah number
  pb?: [number, number][]; // [wordIndex, page] where the page changes inside the ayah
  w?: string[]; // explicit words, only when the split rule below doesn't reproduce the API's words
}

function fail(msg: string): never {
  console.error(`\n✗ VALIDATION FAILED: ${msg}\n`);
  process.exit(1);
}

async function get<T>(url: string, tries = 4): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, 800 * i));
    }
  }
}

const pad = (n: number) => String(n).padStart(3, "0");

async function main() {
  mkdirSync(join(OUT, "quran"), { recursive: true });
  mkdirSync(join(OUT, "search"), { recursive: true });

  // Chapters
  const { chapters } = await get<{ chapters: Chapter[] }>(`${QURAN_COM}/chapters?language=ar`);
  if (chapters.length !== 114) fail(`expected 114 chapters, got ${chapters.length}`);
  const chaptersOut = chapters.map((c) => ({
    id: c.id,
    name_arabic: SPELLING[c.name_arabic] ?? c.name_arabic,
    name_simple: c.name_simple,
    revelation_place: c.revelation_place,
    revelation_order: c.revelation_order,
    verses_count: c.verses_count,
    pages: c.pages,
    bismillah_pre: c.bismillah_pre,
  }));
  const totalDeclared = chaptersOut.reduce((a, c) => a + c.verses_count, 0);
  if (totalDeclared !== TOTAL_AYAHS) fail(`chapters declare ${totalDeclared} ayahs, expected ${TOTAL_AYAHS}`);
  writeFileSync(join(OUT, "chapters.json"), JSON.stringify(chaptersOut));

  // Juz (the API lists each juz twice; keep one per number)
  const { juzs } = await get<{ juzs: { juz_number: number; verse_mapping: Record<string, string>; first_verse_id: number; verses_count: number }[] }>(`${QURAN_COM}/juzs`);
  const juzMap = new Map<number, (typeof juzs)[number]>();
  for (const j of juzs) if (!juzMap.has(j.juz_number)) juzMap.set(j.juz_number, j);
  const juzOut = [...juzMap.values()]
    .sort((a, b) => a.juz_number - b.juz_number)
    .map((j) => ({ juz_number: j.juz_number, verse_mapping: j.verse_mapping, first_verse_id: j.first_verse_id, verses_count: j.verses_count }));
  if (juzOut.length !== 30) fail(`expected 30 juz, got ${juzOut.length}`);
  writeFileSync(join(OUT, "juz.json"), JSON.stringify(juzOut));

  // Surahs
  let total = 0;
  let explicitWords = 0;
  for (const c of chapters) {
    const verses: ApiVerse[] = [];
    for (let page = 1; ; page++) {
      const d = await get<{ verses: ApiVerse[]; pagination: { total_pages: number } }>(
        `${QURAN_COM}/verses/by_chapter/${c.id}?words=true&word_fields=text_uthmani,page_number&fields=text_uthmani&per_page=50&page=${page}`,
      );
      verses.push(...d.verses);
      if (page >= d.pagination.total_pages) break;
    }
    if (verses.length !== c.verses_count) fail(`surah ${c.id}: got ${verses.length} ayahs, chapters.json says ${c.verses_count}`);
    verses.forEach((v, i) => {
      if (v.verse_number !== i + 1) fail(`surah ${c.id}: ayah order broken at ${v.verse_key}`);
    });

    const out: OutVerse[] = verses.map((v) => {
      const u = v.text_uthmani.trim();
      const apiWords = v.words.filter((w) => w.char_type_name === "word");
      const derived = splitWords(u);
      // The word list adds small iqlab/tanween meems (U+06E2, U+06ED) that text_uthmani omits; positions matter
      // (recitation timings index words by position), so compare with that mark removed.
      const noMeem = (t: string) => t.replace(/[\u06D6-\u06ED\s]/g, "");
      const same = derived.length === apiWords.length && derived.every((w, i) => noMeem(w) === noMeem(apiWords[i].text_uthmani));
      const rec: OutVerse = { n: v.verse_number, id: v.id, u, p: apiWords[0]?.page_number ?? v.page_number, j: v.juz_number, h: v.hizb_number };
      if (v.sajdah_number) rec.s = v.sajdah_number;
      const pb: [number, number][] = [];
      apiWords.forEach((w, i) => {
        if (i > 0 && w.page_number !== apiWords[i - 1].page_number) pb.push([i, w.page_number]);
      });
      if (pb.length) rec.pb = pb;
      // Only how the ayah is divided is taken from the word list, never its spelling: two of its words are wrong (11:13, 80:25).
      if (!same && derived.length !== apiWords.length) {
        const tokens = u.split(/\s+/);
        let at = 0;
        rec.w = apiWords.map((w) => tokens.slice(at, (at += w.text_uthmani.replace(/\u200f/g, "").trim().split(/\s+/).length)).join(" "));
        if (rec.w.join(" ") !== tokens.join(" ")) fail(`${v.verse_key}: its words don't add up to its text`);
        explicitWords++;
      }
      return rec;
    });

    // Basmala must never be merged into ayah 1, except in al-Fatiha where it *is* ayah 1.
    // Compare on bare letters so differences in diacritic encoding don't matter.
    const bare = (t: string) => t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/ٱ/g, "ا").replace(/\s+/g, " ").trim();
    const startsWithBasmala = bare(out[0].u).startsWith("بسم الله الرحمن الرحيم");
    if (c.id === 1 && !startsWithBasmala) fail("1:1 should be the Basmala");
    if (c.id !== 1 && startsWithBasmala) fail(`${c.id}:1 has the Basmala merged into it`);

    total += out.length;
    writeFileSync(join(OUT, "quran", `${pad(c.id)}.json`), JSON.stringify({ id: c.id, verses: out }));
    process.stdout.write(`\r${c.id}/114 surahs`);
  }
  if (total !== TOTAL_AYAHS) fail(`wrote ${total} ayahs, expected ${TOTAL_AYAHS}`);
  console.log(`\n✓ ${total} ayahs in 114 files (${explicitWords} ayahs needed an explicit word list)`);

  // Diacritic-free text for offline search, one string per global ayah id (index 0 = 1:1).
  const clean = await get<{ data: { surahs: { number: number; ayahs: { numberInSurah: number; text: string }[] }[] } }>(`${ALQURAN}/quran/quran-simple-clean`);
  const texts: string[] = [];
  for (const s of clean.data.surahs) {
    const expected = chapters[s.number - 1].verses_count;
    if (s.ayahs.length !== expected) fail(`clean text surah ${s.number}: ${s.ayahs.length} ayahs, expected ${expected}`);
    s.ayahs.forEach((a, i) => {
      let t = a.text.replace(/^﻿/, "").trim();
      // This edition prefixes ayah 1 with the Basmala; strip it so search hits match the ayah itself.
      if (i === 0 && s.number !== 1 && s.number !== 9) t = t.replace(/^بسم الله الرحمن الرحيم\s*/, "");
      texts.push(t);
    });
  }
  if (texts.length !== TOTAL_AYAHS) fail(`clean text has ${texts.length} ayahs`);
  writeFileSync(join(OUT, "search", "quran-clean.json"), JSON.stringify(texts));
  console.log(`✓ search text: ${texts.length} ayahs`);
}

await main();
