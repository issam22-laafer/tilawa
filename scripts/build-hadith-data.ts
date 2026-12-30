#!/usr/bin/env -S node --experimental-strip-types
/**
 * Build the bundled hadith data in public/data/hadith/ from fawazahmed0/hadith-api (The Unlicense).
 * The output is committed, so the app build never depends on jsDelivr being reachable.
 *
 *   npm run build:hadith
 *
 * Writes
 *   books.json                       the ten books: names, counts, collection status
 *   {book}/sections.json             kitab number, English name, hadith range and count
 *   {book}/grades/{section}.json     grades from the data (books that have graders only)
 *   40/{book}.json                   full Arabic text of the 40-hadith books (precached)
 *   40/{book}.{eng|fra}.json         their translations (on demand)
 *   daily-pool.json                  ~365 short hadiths from Bukhari, Muslim, Nawawi, Qudsi
 * and src/data/hadith/sections-ar.json keeps its filled titles and gains empty slots for new sections.
 *
 * The text is never edited. Fails on any validation error and prints the missing Arabic titles.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeArabic } from "../src/lib/arabic-normalize.ts";

const BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1";
const OUT = fileURLToPath(new URL("../public/data/hadith/", import.meta.url));
const AR_TITLES = fileURLToPath(new URL("../src/data/hadith/sections-ar.json", import.meta.url));

interface Grade {
  name: string;
  grade: string;
}
interface InfoHadith {
  hadithnumber: number;
  arabicnumber: number;
  grades: Grade[];
  reference: { book: number; hadith: number };
}
interface Range {
  hadithnumber_first: number;
  hadithnumber_last: number;
  arabicnumber_first: number;
  arabicnumber_last: number;
}
interface InfoBook {
  metadata: { name: string; sections: Record<string, string>; section_details: Record<string, Range>; last_hadithnumber: number };
  hadiths: InfoHadith[];
}
interface EditionHadith {
  hadithnumber: number;
  arabicnumber: number;
  text: string;
  grades: Grade[];
  reference: { book: number; hadith: number };
}
interface Edition {
  metadata: { name: string };
  hadiths: EditionHadith[];
}

/** Display order on the hadith home page. */
const BOOKS: {
  key: string;
  ar: string;
  en: string;
  fr: string;
  authorAr: string | null;
  authorEn: string | null;
  forty: boolean;
  status: "sahih" | null;
}[] = [
  { key: "nawawi", ar: "الأربعون النووية", en: "Forty Hadith of an-Nawawi", fr: "Les quarante hadiths d’an-Nawawi", authorAr: "الإمام النووي", authorEn: "Imam an-Nawawi", forty: true, status: null },
  { key: "qudsi", ar: "الأحاديث القدسية الأربعون", en: "Forty Hadith Qudsi", fr: "Quarante hadiths qudsi", authorAr: null, authorEn: null, forty: true, status: null },
  { key: "bukhari", ar: "صحيح البخاري", en: "Sahih al-Bukhari", fr: "Sahih al-Bukhari", authorAr: "الإمام البخاري", authorEn: "Imam al-Bukhari", forty: false, status: "sahih" },
  { key: "muslim", ar: "صحيح مسلم", en: "Sahih Muslim", fr: "Sahih Muslim", authorAr: "الإمام مسلم", authorEn: "Imam Muslim", forty: false, status: "sahih" },
  { key: "abudawud", ar: "سنن أبي داود", en: "Sunan Abi Dawud", fr: "Sunan Abi Dawud", authorAr: "أبو داود السجستاني", authorEn: "Abu Dawud as-Sijistani", forty: false, status: null },
  { key: "tirmidhi", ar: "جامع الترمذي", en: "Jami` at-Tirmidhi", fr: "Jami‘ at-Tirmidhi", authorAr: "الإمام الترمذي", authorEn: "Imam at-Tirmidhi", forty: false, status: null },
  { key: "nasai", ar: "سنن النسائي", en: "Sunan an-Nasa'i", fr: "Sunan an-Nasa’i", authorAr: "الإمام النسائي", authorEn: "Imam an-Nasa'i", forty: false, status: null },
  { key: "ibnmajah", ar: "سنن ابن ماجه", en: "Sunan Ibn Majah", fr: "Sunan Ibn Majah", authorAr: "ابن ماجه القزويني", authorEn: "Ibn Majah al-Qazwini", forty: false, status: null },
  { key: "malik", ar: "موطأ مالك", en: "Muwatta Malik", fr: "Al-Muwatta’ de Malik", authorAr: "الإمام مالك بن أنس", authorEn: "Imam Malik ibn Anas", forty: false, status: null },
  { key: "dehlawi", ar: "الأربعون للدهلوي", en: "Forty Hadith of Shah Waliullah", fr: "Les quarante hadiths de Shah Waliullah", authorAr: "شاه ولي الله الدهلوي", authorEn: "Shah Waliullah Dehlawi", forty: true, status: null },
];
const DAILY_FROM = ["bukhari", "muslim", "nawawi", "qudsi"];
const DAILY_SIZE = 365;

const errors: string[] = [];
const warnings: string[] = [];
const fail = (m: string) => errors.push(m);
const warn = (m: string) => warnings.push(m);

/** In a few texts a vowel stands after a space: back to its letter, as in src/features/adhkar/data.ts. */
const joinVowels = (s: string) =>
  s.replace(/([\u0621-\u064A])([\u064B-\u0652]*)\s+([\u064B-\u0652]+)(?![\u0621-\u0652])/g, (_, letter: string, has: string, stray: string) =>
    letter + has + [...stray].filter((c) => (c === "\u0651" ? !has.includes(c) : !/[\u064B-\u0650\u0652]/.test(has))).join(""));

async function get<T>(path: string): Promise<T> {
  for (const url of [`${BASE}${path}.min.json`, `${BASE}${path}.json`]) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url);
        if (res.ok) return JSON.parse(joinVowels(await res.text())) as T;
        if (res.status === 404) break;
      } catch {
        /* retry */
      }
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  throw new Error(`Could not fetch ${path}`);
}
async function size(path: string): Promise<number | null> {
  try {
    const res = await fetch(`${BASE}${path}.min.json`, { method: "HEAD" });
    const n = Number(res.headers.get("content-length"));
    return n > 0 ? n : null;
  } catch {
    return null;
  }
}
function write(rel: string, data: unknown) {
  const file = join(OUT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data));
}

// Short, self-contained narrations for "hadith of the day": the Prophet's words must be in the text,
// and chains that only point to another narration ("…مثله", "بهذا الإسناد") are left out.
const PROPHET = /(قال رسول الله|ان رسول الله|عن النبي|ان النبي|قال النبي|سمعت رسول الله|عن رسول الله)/;
const POINTER = /(مثله|نحوه|بهذا الاسناد|بمعناه|بمثل)$/;
function dailyOk(text: string) {
  // Letters and spaces only, so trailing punctuation or direction marks (U+200F…) can't hide a pointer.
  const n = normalizeArabic(text).replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ").trim();
  return text.length >= 80 && text.length <= 400 && PROPHET.test(n) && !POINTER.test(n) && !/(بنحوه|بمثله|بهذا الاسناد|مثل ذلك|نحو حديث|بمعني حديث)/.test(n.slice(-40));
}

const info = await get<Record<string, InfoBook>>("/info");
const arTitles: Record<string, Record<string, string>> = existsSync(AR_TITLES) ? JSON.parse(readFileSync(AR_TITLES, "utf8")) : {};
const books = [];
const dailyCandidates: Record<string, { book: string; number: number; section: number; text: string }[]> = {};
const missing: Record<string, number[]> = {};

for (const b of BOOKS) {
  const ib = info[b.key];
  if (!ib) {
    fail(`${b.key}: not in info.json`);
    continue;
  }
  const bySection = new Map<number, InfoHadith[]>();
  for (const h of ib.hadiths) {
    const list = bySection.get(h.reference.book) ?? [];
    list.push(h);
    bySection.set(h.reference.book, list);
  }

  // Sections. Hadiths whose reference is {book: 0} have no kitab in the source; like the API's own
  // section files, they live in section 0 (after its in-range hadiths, e.g. Muslim's introduction).
  const sections = [];
  // The source names the book of oaths and vows after the one that follows it, whose hadiths it has no text for.
  if (b.key === "nasai") ib.metadata.sections[35] = "The Book of Oaths and Vows";
  for (const [k, en] of Object.entries(ib.metadata.sections)) {
    const n = Number(k);
    const list = bySection.get(n) ?? [];
    if (!list.length) continue;
    const r = ib.metadata.section_details[k];
    if (!r) fail(`${b.key} §${n}: no section_details`);
    const inRange = (h: InfoHadith) => !!r && h.hadithnumber >= r.hadithnumber_first && h.hadithnumber <= r.hadithnumber_last;
    const strays = n === 0 ? list.filter((h) => !inRange(h)).length : 0;
    const out = list.filter((h) => n !== 0 && !inRange(h));
    if (out.length) fail(`${b.key} §${n}: ${out.length} hadiths outside section_details ${r?.hadithnumber_first}–${r?.hadithnumber_last}`);
    if (strays) warn(`${b.key}: ${strays} hadiths have no kitab reference in the source (kept in section 0)`);
    const nums = list.map((h) => h.hadithnumber);
    const declared = r && r.hadithnumber_last > 0;
    sections.push({
      n,
      en: en.trim(),
      first: declared ? r.hadithnumber_first : Math.min(...nums),
      last: declared ? r.hadithnumber_last : Math.max(...nums),
      count: list.length,
      ...(strays ? { strays } : {}),
    });
  }
  const counted = sections.reduce((s, x) => s + x.count, 0);
  if (counted !== ib.hadiths.length) fail(`${b.key}: sections hold ${counted} hadiths, book has ${ib.hadiths.length}`);
  write(`${b.key}/sections.json`, sections);

  // Grades: only those in the data, per section, as [grader, grade] pairs.
  const graded = ib.hadiths.some((h) => h.grades.length);
  if (graded)
    for (const s of sections) {
      const out: Record<string, [string, string][]> = {};
      for (const h of bySection.get(s.n) ?? []) if (h.grades.length) out[h.hadithnumber] = h.grades.map((g) => [g.name.trim(), g.grade.trim()]);
      write(`${b.key}/grades/${s.n}.json`, out);
    }

  // Arabic titles: keep what is filled, add empty slots for sections not listed yet.
  const titles = (arTitles[b.key] ??= {});
  for (const s of sections) {
    titles[s.n] ??= "";
    if (!titles[s.n]) (missing[b.key] ??= []).push(s.n);
  }

  // Full texts: the 40-hadith books are bundled; Bukhari and Muslim are read for the daily pool.
  if (b.forty || DAILY_FROM.includes(b.key)) {
    const ed = await get<Edition>(`/editions/ara-${b.key}`);
    if (ed.hadiths.length !== ib.hadiths.length) fail(`${b.key}: edition has ${ed.hadiths.length} hadiths, info has ${ib.hadiths.length}`);
    // Bundled books must be complete; gaps in the big books are upstream and shown as such in the UI.
    const empty = ed.hadiths.filter((h) => !h.text?.trim()).map((h) => h.hadithnumber);
    if (empty.length && b.forty) fail(`${b.key}: empty text for ${empty.join(", ")}`);
    else if (empty.length) warn(`${b.key}: ${empty.length} hadiths with empty Arabic text in the source (e.g. ${empty.slice(0, 5).join(", ")})`);
    if (b.forty) {
      write(
        `40/${b.key}.json`,
        ed.hadiths.map((h) => ({ n: h.hadithnumber, an: h.arabicnumber, text: h.text })),
      );
      for (const lang of ["eng", "fra"]) {
        try {
          const tr = await get<Edition>(`/editions/${lang}-${b.key}`);
          write(`40/${b.key}.${lang}.json`, Object.fromEntries(tr.hadiths.map((h) => [h.hadithnumber, h.text])));
        } catch {
          console.warn(`  (no ${lang}-${b.key})`);
        }
      }
    }
    if (DAILY_FROM.includes(b.key))
      dailyCandidates[b.key] = ed.hadiths
        .filter((h) => dailyOk(h.text))
        .map((h) => ({ book: b.key, number: h.hadithnumber, section: h.reference.book, text: h.text }));
  }

  books.push({
    key: b.key,
    ar: b.ar,
    en: b.en,
    fr: b.fr,
    authorAr: b.authorAr,
    authorEn: b.authorEn,
    hadithCount: ib.hadiths.length,
    sectionCount: sections.length,
    hasSections: !b.forty,
    collectionStatus: b.status,
    graded,
    bytes: b.forty ? null : await size(`/editions/ara-${b.key}1`),
  });
  console.log(`${b.key}: ${ib.hadiths.length} hadiths, ${sections.length} sections${graded ? ", graded" : ""}`);
}

// Daily pool: every 40-hadith candidate, then Bukhari and Muslim spread evenly to fill ~365.
const pool: { book: string; number: number; section: number; text: string }[] = [...(dailyCandidates.nawawi ?? []), ...(dailyCandidates.qudsi ?? [])];
const big = [...(dailyCandidates.bukhari ?? []), ...(dailyCandidates.muslim ?? [])];
const need = DAILY_SIZE - pool.length;
for (let i = 0; i < need && big.length; i++) pool.push(big[Math.floor((i * big.length) / need)]);
if (pool.length < 300) fail(`daily pool has only ${pool.length} entries`);
const seen = new Set<string>();
for (const p of pool) {
  const k = `${p.book}:${p.number}`;
  if (seen.has(k)) fail(`daily pool duplicate ${k}`);
  seen.add(k);
}

for (const p of pool) if (!p.text.trim()) fail(`daily pool: empty ${p.book}:${p.number}`);
if (warnings.length) console.warn(`\n${warnings.length} upstream note(s):\n  ${warnings.join("\n  ")}`);
if (errors.length) {
  console.error(`\n${errors.length} validation error(s):\n  ${errors.join("\n  ")}`);
  process.exit(1);
}

write("books.json", books);
write("daily-pool.json", pool);
mkdirSync(dirname(AR_TITLES), { recursive: true });
writeFileSync(AR_TITLES, JSON.stringify(arTitles, null, 2) + "\n");

console.log(`\ndaily pool: ${pool.length} (${pool.filter((p) => p.book === "nawawi" || p.book === "qudsi").length} from the 40-hadith books)`);
const total = Object.values(missing).reduce((s, l) => s + l.length, 0);
console.log(`Arabic section titles missing: ${total}`);
for (const [b, list] of Object.entries(missing)) console.log(`  ${b}: ${list.length} (sections ${list.join(", ")})`);
