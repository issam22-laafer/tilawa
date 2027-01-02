#!/usr/bin/env node
/**
 * Builds src/data/sunan.json from scripts/sunan-source.mjs, and src/data/duas.json from scripts/duas-source.mjs: every hadith is cut, letter for letter, out of Sahih
 * al-Bukhari, Sahih Muslim or one of the four Sunan (fawazahmed0/hadith-api@1, The Unlicense), with its English and
 * French translations (there is no French edition of at-Tirmidhi). A hadith of the four Sunan is taken only when
 * Al-Albani graded it sahih or hasan; its grades are kept with it. When another of the graders called it weak, the
 * source must say so (`differ`), and the page tells the reader. A few well-known sunnahs are in other books: their
 * texts, as HadeethEnc.com and Mishkat al-Masabih have them, are in scripts/sunan-extra.json (`extra`).
 * Only the marks around the words are tidied: straight quotes become «…», direction marks and doubled spaces go.
 *   node scripts/build-sunan.mjs [folder]   (a folder holding ara-bukhari.json … eng-tirmidhi.json; else downloaded)
 */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { CATEGORIES } from "./sunan-source.mjs";
import { DUAS, MEANING } from "./duas-source.mjs";

const EXTRA = JSON.parse(readFileSync(new URL("./sunan-extra.json", import.meta.url), "utf8"));
const BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";
const BOOKS = { b: "bukhari", m: "muslim", d: "abudawud", t: "tirmidhi", n: "nasai", i: "ibnmajah" };
const SAHIH = ["bukhari", "muslim"];
const NO_FRENCH = "tirmidhi";
const LANGS = ["ara", "eng", "fra"];
const folder = process.argv[2];
const data = {};
await Promise.all(
  Object.values(BOOKS).flatMap((book) =>
    LANGS.filter((l) => !(l === "fra" && book === NO_FRENCH)).map(async (l) => {
      const name = `${l}-${book}`;
      const file = folder ? JSON.parse(readFileSync(`${folder}/${name}.json`, "utf8")) : await (await fetch(`${BASE}/${name}.min.json`)).json();
      data[name] = new Map(file.hadiths.map((h) => [h.hadithnumber, h]));
    }),
  ),
);

/** The letters of a text without vowels or marks, and where each stands in it. */
function letters(text) {
  let s = "";
  const at = [];
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    if (/[\u0610-\u061a\u064b-\u065f\u0670\u0640\u200e\u200f]/.test(c)) continue;
    c = c.replace(/[أإآٱ]/, "ا").replace("ى", "ي").replace("ة", "ه");
    if (!/[\u0621-\u064a]/.test(c)) c = " ";
    if (c === " " && (s === "" || s.endsWith(" "))) continue;
    s += c;
    at.push(i);
  }
  return { s, at };
}
const words = (x) => letters(x).s.trim();
/** Where `want` starts and ends in the text, on whole words. */
function find(text, want, { after = 0, last = false } = {}) {
  const { s, at } = letters(text);
  const w = words(want);
  const hits = [];
  for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) if ((i === 0 || s[i - 1] === " ") && (i + w.length === s.length || s[i + w.length] === " ") && at[i] >= after) hits.push(i);
  if (!hits.length) return null;
  const i = last ? hits.at(-1) : hits[0];
  const end = i + w.length;
  // The vowels of the last letter belong to it.
  let stop = at[end - 1] + 1;
  while (/[\u064b-\u065f\u0670\u0640]/.test(text[stop] ?? "")) stop++;
  return { start: at[i], stop };
}

/** The marks around the words, never the words. */
const tidy = (s) =>
  s
    .replace(/[\u200e\u200f]/g, "")
    .replace(/\s*<br\s*\/?>\s*/gi, " ")
    .replace(/"\s*([^"]*?)\s*"/g, " «$1»")
    // A word added from another copy of the book is in braces too ("{إليه}"): it isn't an ayah.
    .replace(/\{\s*([^{}\s]+)\s*\}/g, (all, w) => (words(w) === "اليه" ? w : all))
    .replace(/\{\s*([^{}]*?)\s*\}/g, "﴿$1﴾")
    .replace(/،\s*\./g, ".")
    .replace(/\s+([.،؛])/g, "$1")
    .replace(/»\s*\.(?=\s*\S)/g, "».")
    .replace(/[ـ-]\s*((?:رضى|رضي) الله عنه[امن]*)(?:\s*[ـ-])?/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
/** A quote cut open is closed: before the words when its end is left over, after them otherwise. */
function balance(s) {
  if ((s.match(/"/g) ?? []).length % 2 === 0) return s;
  return /"[\s.،\u200e\u200f]*$/.test(s) ? `"${s}` : `${s}"`;
}

function arabic(item) {
  const [k, n] = [item.ref[0], Number(item.ref.slice(1))];
  const h = data[`ara-${BOOKS[k]}`].get(n);
  assert.ok(h?.text, `${item.ref}: not in the book`);
  const text = h.text;
  const start = find(text, item.from, { last: !item.first }) ?? (item.fromLoose && find(text, item.fromLoose, { last: true }));
  assert.ok(start, `${item.ref}: «${item.from}» isn't in: ${words(text)}`);
  let stop = text.length;
  let rest = false;
  if (item.to) {
    const end = find(text, item.to, { after: start.start, last: item.toLast });
    assert.ok(end, `${item.ref}: «${item.to}» isn't after «${item.from}» in: ${words(text)}`);
    stop = end.stop;
    rest = words(text.slice(stop)) !== "";
  }
  const cut = text.slice(start.start, stop);
  const out = tidy(balance(cut));
  assert.equal(words(out), words(cut), `${item.ref}: tidying changed the words`);
  assert.equal(marks(out), marks(cut), `${item.ref}: tidying changed the vowels`);
  return { h, text: out, say: sayIn(item, out), rest };
}
/** Where the words to say are in the text. */
function sayIn(item, out) {
  return [item.say, item.say2].filter(Boolean).map(([a, b]) => {
    const f = find(out, a);
    const l = f && find(out, b, { after: f.start, last: item.toLast });
    assert.ok(f && l, `${item.ref ?? item.extra}: words to say not found (${a} … ${b}) in: ${words(out)}`);
    return [f.start, l.stop];
  });
}
/** The grades of a hadith of the four Sunan, which must be sahih or hasan. */
function grades(item, h) {
  if (SAHIH.includes(BOOKS[item.ref[0]])) return null;
  const list = h.grades.map((g) => [g.name, g.grade]);
  const albani = list.find(([name]) => name.includes("Albani"))?.[1] ?? "";
  assert.ok(/^(Hasan|Sahih)\b/i.test(albani), `${item.ref}: neither sahih nor hasan (${list.join("; ")})`);
  const weak = list.some(([, g]) => /da.?if|munkar|mawdu|shadh|weak/i.test(g));
  assert.equal(Boolean(item.differ), weak, `${item.ref}: ${weak ? "called weak by one, say it with" : "nobody calls it weak, take away"} differ: true (${list.join("; ")})`);
  return list;
}
const marks = (s) => s.replace(/[^\u0621-\u063a\u0641-\u0652\u0670\u0671]/g, "");

function translation(item, l) {
  if (l === "fr" && BOOKS[item.ref[0]] === NO_FRENCH) return undefined;
  const h = data[`${l === "en" ? "eng" : "fra"}-${BOOKS[item.ref[0]]}`].get(Number(item.ref.slice(1)));
  assert.ok(h?.text?.trim(), `${item.ref}: no ${l} translation`);
  let text = h.text.replace(/\s+/g, " ");
  const [from, to] = item[l] ?? [];
  if (to) {
    const i = text.indexOf(to, from ? text.indexOf(from) : 0);
    assert.ok(i >= 0, `${item.ref} ${l}: "${to}" not found in ${text}`);
    text = `${text.slice(0, i + to.length)}`;
  }
  if (from) {
    const i = text.indexOf(from);
    assert.ok(i >= 0, `${item.ref} ${l}: "${from}" not found in ${text}`);
    text = `… ${text.slice(i)}`;
  }
  // The source glues the narrator to the text ("Narrated `Aisha:The Prophet").
  text = text
    .replace(/^([^:"“«]{4,140}):(?=\S)/, "$1: ")
    // References that lost their numbers.
    .replace(/\s*\((?:see [^()]*|sourate(?: \d+, verset)?|xI)\.?\)"?$/i, "")
    // The blessing on the Prophet, written in letters in a few places.
    .replace(/\[SAW\]|\((?:saas|S\.a\.w)\)/g, "(ﷺ)")
    .replace(/:"$/, '"')
    // A grade put into the words: every grade is shown apart.
    .replace(/\s*\((?:Hasan|Sahih|Da['’]?if)\)$/i, "")
    // Marks doubled or set apart from their word.
    .replace(/,(?=[,:])/g, "")
    .replace(/^Narrated \./, "Narrated ")
    .replace(l === "en" ? / +(?=[,)]|\.(?!\.))/g : /(?!)/g, "")
    .trim();
  // French words cut out of a quote get its opening mark back.
  if ((text.match(/»/g) ?? []).length > (text.match(/«/g) ?? []).length) text = text.replace(/^… /, "… « ");
  if ((text.match(/«/g) ?? []).length > (text.match(/»/g) ?? []).length) text = `${text} »`;
  // An inner quote left open or closed alone by the cut.
  const [open, closed] = ["“", "”"].map((c) => text.split(c).length - 1);
  if (closed > open) text = text.replace(/”(?=[^”]*$)/, "");
  if (open > closed) text = `${text}”`;
  // Many English texts lost their last quote mark.
  return (text.match(/"/g) ?? []).length % 2 && !text.endsWith('"') ? `${text}"` : text;
}

/** Every wrong pointer is told at once. */
const wrong = [];
const attempt = (fn) => {
  try {
    return fn();
  } catch (e) {
    wrong.push(e.message);
    return null;
  }
};
const three = ([ar, en, fr]) => ({ ar, en, fr });
const build = (categories) => categories.map((c) => ({
  slug: c.slug,
  ...(c.group && { group: c.group }),
  title: three(c.t),
  about: three(c.d),
  items: c.items.map((item) => {
    if (item.extra) {
      const { text, en, fr, ...source } = EXTRA[item.extra];
      const say = attempt(() => sayIn(item, text)) ?? [];
      return { id: item.id, title: three(item.t), how: three(item.h), source, text, ...(say.length && { say }), en, fr };
    }
    const cut = attempt(() => arabic(item));
    const [en, fr] = ["en", "fr"].map((l) => attempt(() => translation(item, l)));
    if (!cut) return null;
    const { h, text, say, rest } = cut;
    const graded = attempt(() => grades(item, h));
    const known = item.ref[0] === "m" ? Math.floor(Number(h.arabicnumber)) : h.hadithnumber;
    return {
      id: item.id,
      title: three(item.t),
      how: three(item.h),
      book: BOOKS[item.ref[0]],
      number: h.hadithnumber,
      // Muslim is known by the numbers of Abd al-Baqi's edition ("725.01" in the data is one of the chains of 725).
      ...(known !== h.hadithnumber && { known }),
      section: h.reference.book,
      ...(graded && { grades: graded }),
      ...(item.differ && { differ: true }),
      text,
      ...(say.length && { say }),
      // The hadith goes on in the book after these words.
      ...(rest && { rest }),
      en,
      fr,
    };
  }),
}));

/** The du'a alone in a translation: its last mention that opens as a du'a does, up to where its quote or bracket ends. */
const OPENS = { en: /(?:O|0|Oh) (?:Allah|God|Lord|our Lord|Living|Possessor|Turner)|Our Lord|My Lord|In the [Nn]ame|I seek refuge|I have (?:submitted|surrendered)|Praise|All praise|Glory|There is no|None has|May |Blessed/, fr: /(?:Ô|O|Oh) (?:Allah|Dieu|Seigneur|notre Seigneur|Vivant)|Notre Seigneur|Mon Seigneur|Seigneur|Au nom|Je cherche|Louange|Gloire|Il n[’']y a|Nulle divinité|Qu[’']|Que /};
function meaning(x, at, l) {
  const text = x[l];
  const own = MEANING[at]?.[l];
  // The source writes "0 Allah" for "O Allah" here and there.
  const clean = (s) => s.replace(/^0 (?=Allah)/, "O ").replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  if (typeof own === "string") return own;
  if (!text) return undefined;
  if (own)
    return own
      .map(([from, to]) => {
        const a = text.indexOf(from);
        const b = text.indexOf(to, a);
        assert.ok(a >= 0 && b >= 0, `${at} ${l}: «${from} … ${to}» isn't in ${text}`);
        return clean(text.slice(a, b + to.length));
      })
      .join(" … ");
  const from = text.search(OPENS[l]);
  assert.ok(from >= 0, `${at} ${l}: which words are the du'a in ${text}`);
  // Up to the end of the quote or bracket it is in; an at-Tirmidhi also spells it in Latin letters, in brackets after it.
  const open = text.slice(0, from).trimEnd().at(-1);
  const close = { "“": "”", "«": "»", '"': '"', "(": ")", "[": "]" }[open];
  let to = text.length;
  if (/['‘]/.test(open)) to = from + Math.max(0, text.slice(from).search(/['’](?![\p{L}])/u));
  else if (close)
    for (let i = from, depth = 0; i < text.length; i++) {
      if (open !== close && text[i] === open) depth++;
      if (text[i] === close && depth-- === 0) {
        to = i;
        break;
      }
    }
  if (to <= from) to = text.length;
  const latin = text.slice(from, to).search(/[\s,]*\([^()]*[āīūḥṣṭẓḍĀĪŪ]/);
  if (latin > 0) to = from + latin;
  return clean(text.slice(from, to).replace(/[\s,"”»]+$/, ""));
}

const sunnah = (like) => {
  const [slug, id] = like.split("/");
  const x = CATEGORIES.find((c) => c.slug === slug)?.items.find((i) => i.id === id);
  assert.ok(x, `no sunnah ${like}`);
  return x;
};
const source = DUAS.map((c) => ({ ...c, items: c.items.map(({ like, ...own }) => ({ ...(like && sunnah(like)), ...own })) }));
const sunan = build(CATEGORIES);
const duas = build(source).map((c) => ({
  ...c,
  items: c.items.map((x) => {
    if (!x) return null;
    if (!x.say) wrong.push(`${c.slug}/${x.id}: which words are the du'a?`);
    const mean = Object.fromEntries(["en", "fr"].map((l) => [l, attempt(() => meaning(x, `${c.slug}/${x.id}`, l))]));
    return { ...x, mean };
  }),
}));
const known = new Set(duas.flatMap((c) => c.items.map((x) => `${c.slug}/${x?.id}`)));
for (const at of Object.keys(MEANING)) if (!known.has(at)) wrong.push(`a meaning for ${at}, which isn't there`);
if (wrong.length) throw new Error(`\n${[...new Set(wrong)].join("\n")}`);
for (const [name, out] of Object.entries({ sunan, duas })) {
  writeFileSync(new URL(`../src/data/${name}.json`, import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
  console.log(`${name}: ${out.length} categories, ${out.reduce((n, c) => n + c.items.length, 0)} items`);
}
