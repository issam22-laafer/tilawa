#!/usr/bin/env node
/** Self-check of the Chrome extension: when a reminder may come, what is chosen, 1.0 settings, strings and data. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { DEFAULTS, adhkarStillFit, allowedFrom, choose, dueAlert, fitsHour, isNewer, isQuiet, lastPrayer, nextAdhkar, nextAlert, nextPrayer, siteOf, todayNote, withDefaults } from "../extension/core.js";
import { COLORS, LOOK, ORIGINAL, PALETTES, WALLPAPERS, colorsOf, contrast, fadeOf, mix, tonesOf, unreadable } from "../extension/look.js";
import { RECITERS } from "../extension/reciters.js";
import { kindOf } from "../extension/weather.js";
import { PRAYERS, parseCities, searchCities, timesOn } from "../extension/prayer.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const json = (p) => JSON.parse(read(p));
const at = (d, h, m = 0) => new Date(2026, 0, d, h, m);
const s = DEFAULTS; // quiet 23:00 → 07:00

for (const i of [0, 1, 2, 3, 4]) assert.equal(new Set(RECITERS.map((r) => r[i])).size, RECITERS.length, "every reciter once");
assert.ok(RECITERS.some(([id]) => id === DEFAULTS.reciter), "the default reciter exists");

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

// Prayer times: the site's own, as instants, whatever this machine's timezone.
const place = (cc, tz, lat, lng) => ({ ...s, place: { cc, tz, lat, lng } });
const casa = place("MA", "Africa/Casablanca", 33.588, -7.611);
const utc = (...a) => Date.UTC(...a);
const clocks = Object.fromEntries(timesOn(casa, utc(2026, 11, 21, 10)).map((p) => [p.name, p]));
assert.equal(clocks.Dhuhr.clock, "12:34");
assert.equal(clocks.Dhuhr.at, utc(2026, 11, 21, 12, 34), "Morocco is on GMT");
const paris = timesOn(place("FR", "Europe/Paris", 48.857, 2.352), utc(2026, 6, 1, 10));
for (const p of paris) assert.equal(new Date(p.at + 2 * 3600_000).toISOString().slice(11, 16), p.clock, "Paris in summer is GMT+2");
for (let i = 1; i < paris.length; i++) assert.ok(paris[i].at > paris[i - 1].at, "the day's times follow each other");
const D = clocks.Dhuhr.at;
const m = 60_000;
assert.equal(nextPrayer(casa, D).name, "Asr");
assert.equal(nextPrayer(casa, utc(2026, 11, 21, 23)).name, "Fajr", "after Isha: tomorrow's Fajr");
assert.equal(lastPrayer(casa, D).name, "Dhuhr", "its adhan is now");
assert.equal(lastPrayer(casa, D - m).name, "Fajr", "the sunrise has no adhan");
assert.equal(lastPrayer(casa, utc(2026, 11, 21, 2)).name, "Isha", "yesterday's");
assert.equal(nextAlert(casa, D - 60 * m), D);
assert.equal(nextAlert({ ...casa, before: 10 }, D - 60 * m), D - 10 * m);
assert.equal(nextAlert({ ...casa, before: 10 }, D - 10 * m), D, "after the early one, the prayer itself");
assert.equal(nextAlert({ ...casa, alerts: ["Isha"] }, D), clocks.Isha.at);
assert.equal(nextAlert({ ...casa, alerts: [] }, D), undefined);
assert.equal(dueAlert(casa, D + 5 * m).name, "Dhuhr");
assert.equal(dueAlert(casa, D + 40 * m), undefined, "too late to say");
assert.equal(dueAlert({ ...casa, before: 10 }, D - 10 * m).name, "Dhuhr");
assert.equal(dueAlert(casa, D - 10 * m), undefined);

// The morning and evening adhkar.
assert.equal(nextAdhkar(s, "morning", at(1, 3).getTime()), at(1, 7).getTime(), "07:00 without a city");
assert.equal(nextAdhkar(s, "evening", at(1, 18).getTime()), at(2, 17).getTime(), "tomorrow's");
assert.equal(nextAdhkar({ ...s, morning: "08:30" }, "morning", at(1, 3).getTime()), at(1, 8, 30).getTime());
assert.equal(nextAdhkar({ ...s, morning: "off" }, "morning", at(1, 3).getTime()), undefined);
assert.equal(nextAdhkar({ ...casa, quiet: false }, "evening", D), clocks.Asr.at + 20 * m);
assert.ok(adhkarStillFit(s, "morning", at(1, 7), at(1, 10)), "Chrome opened later in the morning");
assert.ok(!adhkarStillFit(s, "morning", at(1, 7), at(1, 15)) && !adhkarStillFit(s, "evening", at(1, 17), at(2, 9)) && adhkarStillFit(s, "evening", at(1, 17), at(1, 21)));
assert.equal(searchCities(parseCities(json("extension/data/cities.json")), "الدار البيضاء")[0].latin, "Casablanca");
assert.equal(read("extension/data/cities.json"), read("public/data/cities.json"), "run npm run build:extension");

// The sunnah of the day.
const note = (y, mo, d, h) => todayNote(new Date(y, mo, d, h), 0);
assert.equal(note(2026, 11, 25, 9), "noteKahf", "a Friday");
assert.equal(note(2026, 11, 27, 16), "noteMonday", "a Sunday afternoon");
assert.equal(note(2026, 11, 27, 9), undefined, "not yet");
assert.equal(note(2026, 1, 22, 16), undefined, "Ramadan 1447: no Monday note");
assert.equal(note(2026, 4, 29, 19), undefined, "13 Dhu al-Hijjah 1447: no fasting");

// The colours: the original ones are those of base.css, and every ready-made one can be read, on any ready-made background too.
const css = read("extension/base.css");
for (const [theme, end] of [["light", "day"], ["dark", "night"]]) {
  for (const key of COLORS) assert.ok(css.includes(`--${key === "sun" ? "gold" : key}-${end}: ${ORIGINAL[theme][key]};`), `${key} (${theme}) differs from base.css`);
  for (const [name, colors] of Object.entries(PALETTES)) {
    const look = { ...s, theme, colors };
    const c = colorsOf(look, theme);
    assert.deepEqual(unreadable(c), [], `${name} (${theme})`);
    assert.ok(contrast(c.muted, c.bg) >= 4.5 && contrast(c.accent, c.bg) >= 4.5, `${name} (${theme}): small text`);
    for (const tones of [...Object.values(WALLPAPERS).map(tonesOf), ["#000000", "#ffffff"]])
      for (const tone of tones) {
        const behind = mix(tone, c.bg, fadeOf(look, tones) / 100);
        assert.ok(contrast(behind, mix(c.text, c.bg, 0.05)) >= 4.5 && contrast(behind, c.accent) >= 3, `${name} (${theme}) on ${tones}`);
      }
  }
}
assert.equal(colorsOf({ colors: { light: { text: "#112233", accent: "red" } } }, "light").quran, "#112233", "the Quran's words follow the text");
assert.notEqual(colorsOf({ colors: { dark: { bg: "#3a0ca3" } } }, "dark").surface, ORIGINAL.dark.surface, "the cards follow the page");
assert.equal(colorsOf({ colors: { light: { accent: "red" } } }, "light").accent, ORIGINAL.light.accent, "only colours");
for (const k of LOOK) assert.ok(k in DEFAULTS, k);

// The same strings in the three languages, and every one the page and the manifest ask for.
const [ar, ...others] = ["ar", "en", "fr"].map((l) => json(`extension/_locales/${l}/messages.json`));
for (const o of others) assert.deepEqual(Object.keys(o).sort(), Object.keys(ar).sort(), "a string is missing in one language");
const asked = [...(read("extension/popup.html") + read("extension/newtab.html")).matchAll(/data-t="(\w+)"/g), ...read("extension/manifest.json").matchAll(/__MSG_(\w+)__/g), ...(read("extension/core.js") + read("extension/popup.js") + read("extension/newtab.js")).matchAll(/\bt\((?:[^()"]*\? "\w+" : )?"(\w+)"/g)];
for (const p of [...PRAYERS, ...COLORS.map((c) => `color_${c}`), ...["own", ...Object.keys(PALETTES)].map((c) => `palette_${c}`), ...["off", "custom", ...Object.keys(WALLPAPERS)].map((w) => `wp_${w}`), "Sunrise", "offline", "audioError", "noteKahf", "noteWhite", "noteMonday", "noteThursday"]) assert.ok(ar[p], p);
// A shortcut: a web address, however it was typed, and nothing else.
for (const [typed, url, called] of [["youtube.com", "https://youtube.com/", "Youtube"], [" http://www.a-b.org/x?y=1#z ", "http://www.a-b.org/x?y=1#z", "A-b"], ["localhost:5173", undefined], ["localhost:5173/x", undefined], ["example.com:8080", "https://example.com:8080/", "Example"], ["javascript:alert(1)", undefined], ["data:text/html,x", undefined], ["chrome://settings", undefined], ["hello", undefined], ["two words.com", undefined], ["", undefined]]) {
  if (typed.startsWith("localhost")) assert.ok(siteOf(typed).url.startsWith("https://localhost:5173/"));
  else assert.deepEqual(siteOf(typed), url && { name: called, url }, typed);
}
for (const [code, kind] of [[0, "Clear"], [2, "Partly"], [3, "Cloudy"], [48, "Fog"], [56, "Drizzle"], [66, "Rain"], [81, "Rain"], [77, "Snow"], [86, "Snow"], [95, "Storm"], [99, "Storm"]]) {
  assert.equal(kindOf(code), kind);
  assert.ok(ar[`w${kind}`] && read("extension/newtab.css").includes(`.${kind === "Clear" ? "sun" : kind.toLowerCase()} {`), `weather ${kind}`);
}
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
// A new version is offered, never the one in use or an older one.
assert.deepEqual([["1.3.10", "1.3.9"], ["1.4", "1.3.12"], ["1.3.12", "1.3.12"], ["1.3.9", "1.3.10"], [undefined, "1.0"]].map((v) => isNewer(...v)), [true, true, false, false, false]);
for (const f of Object.values(json("extension/manifest.json").icons)) assert.ok(existsSync(new URL(`../extension/${f}`, import.meta.url)));
console.log(`extension ok: ${ayahs.length} ayahs, ${sunnah.length} sunnah duas, ${adhkar.length} adhkar`);
