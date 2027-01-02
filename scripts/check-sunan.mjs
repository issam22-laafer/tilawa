#!/usr/bin/env node
/**
 * Self-check for src/data/sunan.json (built by build-sunan.mjs): complete in three languages, every hadith with its
 * place in one of the six books and a sahih or hasan grade (or, for the few from other books, their source), the words to say inside the text, and the sunnah of the day going round all of them.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const sunan = read("src/data/sunan.json");
const sections = Object.fromEntries(["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"].map((b) => [b, read(`public/data/hadith/${b}/sections.json`)]));
const GROUPS = ["prayer", "dhikr", "day", "people", "seasons"];
const count = (s, c) => s.split(c).length - 1;

assert.equal(new Set(sunan.map((c) => c.slug)).size, sunan.length, "two subjects share an address");
const all = [];
for (const c of sunan) {
  assert.ok(GROUPS.includes(c.group), `${c.slug}: group`);
  assert.equal(new Set(c.items.map((x) => x.id)).size, c.items.length, `${c.slug}: two sunnahs share an address`);
  for (const x of [c, ...c.items]) for (const field of x === c ? ["title", "about"] : ["title", "how"]) for (const l of ["ar", "en", "fr"]) assert.ok(x[field][l]?.trim(), `${c.slug}/${x.id ?? ""}: no ${field} in ${l}`);
  for (const x of c.items) all.push(c.slug);
  for (const x of c.items) checkItem(x, `${c.slug}/${x.id}`);
}
/** One hadith: where it is in the six books and how it is graded, or its source when it is from another book. */
function checkItem(x, at) {
  if (x.source) {
    assert.ok(!x.book && x.text && /^https:/.test(x.source.url), `${at}: source`);
    for (const f of ["name", "site", "grade"]) for (const l of ["ar", "en", "fr"]) assert.ok(x.source[f][l], `${at}: no ${f} in ${l}`);
    checkText(x, at);
    return;
  }
  const section = sections[x.book]?.find((s) => s.n === x.section);
  assert.ok(section && x.number >= section.first && x.number <= section.last, `${at}: ${x.book} ${x.number} isn't in its section ${x.section}`);
  assert.ok(x.text && x.en && (x.fr || x.book === "tirmidhi"), `${at}: a text is missing`);
  const sahih = ["bukhari", "muslim"].includes(x.book);
  assert.equal(!x.grades, sahih, `${at}: grades`);
  if (x.grades) {
    assert.match(x.grades.find(([name]) => name.includes("Albani"))?.[1] ?? "", /^(Hasan|Sahih)\b/i, `${at}: graded neither sahih nor hasan`);
    assert.equal(x.grades.some(([, g]) => /da.?if|munkar|mawdu|shadh|weak/i.test(g)), x.differ === true, `${at}: the reader must be told when scholars differ`);
  }
  checkText(x, at);
}
function checkText(x, at) {
  assert.ok(!/["\u200e\u200f<>{}]|«\s*\.?\s*»| {2}/.test(x.text), `${at}: marks left in the text`);
  assert.equal(count(x.text, "«"), count(x.text, "»"), `${at}: a quote isn't closed`);
  assert.equal(count(x.text, "﴿"), count(x.text, "﴾"), `${at}: an ayah isn't closed`);
  let end = 0;
  for (const [a, b] of x.say ?? []) {
    assert.ok(a >= end && b > a && b <= x.text.length, `${at}: words to say out of place`);
    assert.ok(!/[«»]/.test(x.text.slice(a, b)) && (a === 0 || !/[\u0621-\u0652]/.test(x.text[a - 1])) && !/[\u0621-\u0652]/.test(x.text[b] ?? ""), `${at}: words to say cut in a word`);
    end = b;
  }
}
// data.ts, sunnahOfDay: steps of 37.
const days = all.map((_, i) => (i * 37) % all.length);
assert.equal(new Set(days).size, all.length, "the sunnah of the day skips some");
days.forEach((d, i) => assert.notEqual(all[d], all[days[(i + 1) % days.length]], "one subject two days running"));
assert.deepEqual([...new Set(sunan.map((c) => c.group))].sort(), [...GROUPS].sort(), "a group without subjects");
const refs = sunan.flatMap((c) => c.items.map((x) => `${c.slug} ${x.book} ${x.number}`));
assert.equal(new Set(refs).size, refs.length, "one hadith twice on a page");
console.log(`sunan ok: ${sunan.length} subjects, ${all.length} sunnahs`);

// The du'as (src/data/duas.json): the same, and each with its own words and what they mean.
const duas = read("src/data/duas.json");
assert.equal(new Set(duas.map((c) => c.slug)).size, duas.length, "two subjects of du'as share an address");
let count2 = 0;
for (const c of duas) {
  assert.equal(new Set(c.items.map((x) => x.id)).size, c.items.length, `${c.slug}: two du'as share an address`);
  for (const l of ["ar", "en", "fr"]) assert.ok(c.title[l] && c.about[l], `${c.slug}: no title in ${l}`);
  for (const x of c.items) {
    const at = `duas/${c.slug}/${x.id}`;
    count2++;
    for (const l of ["ar", "en", "fr"]) assert.ok(x.title[l]?.trim() && x.how[l]?.trim(), `${at}: no title in ${l}`);
    checkItem(x, at);
    assert.ok(x.say?.length, `${at}: which words are the du'a?`);
    for (const l of ["en", "fr"]) {
      const m = x.mean[l];
      assert.ok(m?.trim() && !/[\u0621-\u064a]/.test(m), `${at}: no meaning in ${l}`);
      assert.equal(count(m, "«"), count(m, "»"), `${at}: a quote isn't closed in ${l}`);
    }
  }
}
// data.ts, duaOfDay: steps of 37.
assert.equal(new Set(Array.from({ length: count2 }, (_, i) => (i * 37) % count2)).size, count2, "the du'a of the day skips some");
console.log(`duas ok: ${duas.length} subjects, ${count2} du'as`);
