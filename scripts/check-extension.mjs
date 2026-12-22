#!/usr/bin/env node
/** Self-check of the Chrome extension: when a reminder may come, what is chosen, 1.0 settings, strings and data. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { DEFAULTS, allowedFrom, choose, fitsHour, isQuiet, withDefaults } from "../extension/core.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const json = (p) => JSON.parse(read(p));
const at = (d, h, m = 0) => new Date(2026, 0, d, h, m);
const s = DEFAULTS; // quiet 23:00 → 07:00

assert.deepEqual([22, 23, 3, 7].map((h) => isQuiet(s, at(1, h))), [false, true, true, false]);
const nap = { ...s, quietFrom: "13:00", quietTo: "15:00" };
assert.deepEqual([12, 13, 15].map((h) => isQuiet(nap, at(1, h))), [false, true, false]);

const next = (settings, d) => allowedFrom(settings, d.getTime()).getTime();
assert.equal(next(s, at(1, 12)), at(1, 12).getTime(), "a normal hour is left alone");
assert.equal(next(s, at(1, 23, 30)), at(2, 7).getTime(), "before midnight: the next morning");
assert.equal(next(s, at(2, 3)), at(2, 7).getTime(), "after midnight: the same morning");
assert.equal(next({ ...s, quiet: false }, at(1, 23, 30)), at(1, 23, 30).getTime());
assert.equal(next({ ...s, pausedUntil: at(1, 14).getTime() }, at(1, 12)), at(1, 14).getTime(), "after the pause");
assert.equal(next({ ...s, pausedUntil: at(1, 23, 30).getTime() }, at(1, 12)), at(2, 7).getTime(), "a pause that ends in the quiet hours");

assert.deepEqual(withDefaults({ kind: "dua", minutes: 15 }), { ...s, sources: ["quranDua", "sunnahDua", "adhkar"], minutes: 15 });
assert.deepEqual(withDefaults({ kind: "ayah" }).sources, ["ayah"]);
assert.deepEqual(withDefaults({ kind: "both" }), s);
assert.deepEqual(withDefaults(), s);

const pool = ["a", "b", "c", "d"].map((id) => ({ id }));
for (const r of [0, 0.5, 0.99]) assert.ok(["c", "d"].includes(choose(pool, ["a", "x", "b", "c"], () => r).id), "the recent half is left out");
assert.equal(choose(pool.slice(0, 1), ["a"]).id, "a", "a single item can come again");
assert.ok(fitsHour({ when: 1 }, 8) && !fitsHour({ when: 1 }, 18) && fitsHour({ when: 2 }, 18) && !fitsHour({ when: 2 }, 8) && fitsHour({ when: 0 }, 3));

// The same strings in the three languages, and every one the page and the manifest ask for.
const [ar, ...others] = ["ar", "en", "fr"].map((l) => json(`extension/_locales/${l}/messages.json`));
for (const o of others) assert.deepEqual(Object.keys(o).sort(), Object.keys(ar).sort(), "a string is missing in one language");
const asked = [...read("extension/popup.html").matchAll(/data-t="(\w+)"/g), ...read("extension/manifest.json").matchAll(/__MSG_(\w+)__/g), ...(read("extension/core.js") + read("extension/popup.js")).matchAll(/\bt\((?:[^()"]*\? "\w+" : )?"(\w+)"/g)];
for (const [, key] of asked) assert.ok(ar[key], `no string "${key}"`);
for (const m of [ar, ...others]) assert.ok(m.description.message.length <= 132, "the store takes 132 characters at most");

// The texts are the site's own, letter for letter.
const { ayahs, sunnah, adhkar } = json("extension/data/items.json");
const quran = {};
for (const x of ayahs) {
  const verses = (quran[x.s] ??= json(`public/data/quran/${String(x.s).padStart(3, "0")}.json`).verses);
  assert.equal(x.text, verses[x.a - 1].u.replace(/^۞\s*/, ""), `ayah ${x.id} differs from the site`);
}
const sahih = new Map(json("src/data/adhkar/sunnah-duas.json").map((x) => [x.id, x]));
assert.equal(sunnah.length, sahih.size);
for (const x of sunnah) {
  assert.equal(x.text, sahih.get(x.id).text, `dua ${x.id} differs from its hadith`);
  assert.ok(ar[x.book] && x.cite > 0 && !/["\u200f]/.test(x.text), `dua ${x.id}`);
}
const source = new Map(json("src/data/adhkar/morning-evening.json").map((x) => [`d${x.order}`, x]));
for (const x of adhkar) assert.equal(x.text, source.get(x.id).content, `dhikr ${x.id} differs from the site`);
for (const f of Object.values(json("extension/manifest.json").icons)) assert.ok(existsSync(new URL(`../extension/${f}`, import.meta.url)));
console.log(`extension ok: ${ayahs.length} ayahs, ${sunnah.length} sunnah duas, ${adhkar.length} adhkar`);
