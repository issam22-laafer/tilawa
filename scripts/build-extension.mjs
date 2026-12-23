#!/usr/bin/env node
/**
 * Fills extension/ (the Chrome extension) from the site's own data: npm run build:extension.
 * Writes data/items.json (ayahs and duas), the icons and the fonts, then rahiquna-extension.zip for the Chrome Web Store.
 * The rest of extension/ (manifest, background, popup, strings) is written by hand.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { splitIsnad } from "../src/features/hadith/parse.ts";

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const json = (p) => JSON.parse(readFileSync(root(p), "utf8"));
for (const d of ["data", "icons", "fonts"]) mkdirSync(root(`extension/${d}`), { recursive: true });

/** Longer than this and a notification shows only the beginning. */
const MAX = 220;
/** Ayahs that hold a dua, each shown whole and as it is in the mushaf. */
const DUA_AYAHS =
  "2:127 2:201 2:250 3:8 3:16 3:53 3:147 3:191 3:193 3:194 7:23 7:126 7:151 11:47 14:35 14:40 14:41 17:24 17:80 18:10 20:114 21:83 21:87 21:89 23:29 23:97 23:109 23:118 25:65 25:74 26:83 27:19 28:16 28:21 28:24 37:100 59:10 60:5 66:11 71:28".split(" ");
/**
 * The adhkar shown: only those whose source is Bukhari, Muslim or a sahih verdict. Left out: 1 (an opening formula, graded hasan),
 * 12-16, 21, 23, 24 and 27 (graded hasan), 17 (a companion's words) and 29 (weak for some).
 */
const SAHIH_ADHKAR = new Set([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 18, 19, 20, 22, 25, 26, 28, 30, 31, 32, 33, 34]);

/**
 * The hadiths of the new tab page: from an-Nawawi's forty and the forty Qudsi, only those narrated by Bukhari or Muslim.
 * Left out: the long ones and those that need a scholar's explanation.
 */
const HADITHS = { nawawi: [1, 3, 5, 6, 7, 9, 10, 13, 15, 16, 20, 21, 22, 23, 26, 34, 35, 37, 38, 40], qudsi: [1, 2, 4, 5, 10, 12, 15, 20, 21, 23, 29, 35, 37, 40] };

const chapters = json("public/data/chapters.json");
const quran = {};
function ayah(key) {
  const [s, a] = key.split(":").map(Number);
  quran[s] ??= json(`public/data/quran/${String(s).padStart(3, "0")}.json`).verses;
  const v = quran[s][a - 1];
  if (v?.n !== a) throw new Error(`ayah ${key} not found`);
  const chapter = chapters.find((c) => c.id === s);
  if (!chapter?.name_arabic || !chapter.name_simple) throw new Error(`surah ${s} has no name`);
  // ۞ marks a quarter of a hizb in the mushaf's layout; it isn't part of the ayah.
  return { text: v.u.replace(/^۞\s*/, ""), surah: chapter.name_arabic, latin: chapter.name_simple, s, a };
}

// One list of ayahs, those that hold a dua marked as such; an id stays the same between versions (saved items keep it).
const duaAyahs = new Set(DUA_AYAHS);
const ayahs = [
  ...DUA_AYAHS.map((k) => ({ id: k, ...ayah(k), dua: true })),
  ...json("src/data/hero-ayah-keys.json").filter((k) => !duaAyahs.has(k)).map((k) => ({ id: k, ...ayah(k) })).filter((x) => x.text.length <= MAX),
];
const clean = (s) => s.replace(/^[،\s]+/, "").replace(/\s+/g, " ").trim();
const adhkar = json("src/data/adhkar/morning-evening.json")
  .filter((x) => SAHIH_ADHKAR.has(x.order))
  // listOnly: Quran recitation and long ones, in the morning and evening lists but never sent alone.
  // when: 0 any time, 1 morning only, 2 evening only.
  .map((x) => ({ id: `d${x.order}`, text: x.content, source: clean(x.source_ar), sourceEn: clean(x.source_en), en: clean(x.translation_en), count: x.count, when: x.type, ...((x.order < 7 || x.content.length > 400) && { listOnly: true }) }));
for (const x of adhkar) if (!x.text || !x.source || !x.en || !x.sourceEn) throw new Error(`dhikr ${x.id} is incomplete`);
// The duas of the Prophet ﷺ (scripts/build-sunnah-duas.mjs, sahih only).
const sunnah = json("src/data/adhkar/sunnah-duas.json").map(({ id, book, number, cite, text }) => ({ id, book, number, cite, text }));
// <br> and the footnote marks "(1)" belong to the source's pages.
const plain = (s) => s.replace(/<br>/g, " ").replace(/\s?\(\d\)/g, "").replace(/\s+/g, " ").trim();
const hadiths = Object.entries(HADITHS).flatMap(([book, numbers]) => {
  const [ar, en, fr] = ["", ".eng", ".fra"].map((l) => json(`public/data/hadith/40/${book}${l}.json`));
  return numbers.map((n) => {
    const text = plain(ar.find((x) => x.n === n).text);
    if (!/البخار|مسلم/.test(text.replace(/[\u064b-\u0652]/g, "")) || !en[n] || !fr[n]) throw new Error(`hadith ${book} ${n}: not from Bukhari or Muslim, or not translated`);
    return { id: `${book}-${n}`, hadith: true, book, number: n, cite: n, text, matn: splitIsnad(text).matn.trim(), en: plain(en[n]), fr: plain(fr[n]) };
  });
});
const surahs = chapters.map((c) => [c.name_arabic, c.name_simple]);
const ids = [...ayahs, ...sunnah, ...adhkar, ...hadiths].map((x) => x.id);
if (new Set(ids).size !== ids.length) throw new Error("two items share an id");
writeFileSync(root("extension/data/items.json"), JSON.stringify({ ayahs, sunnah, adhkar, hadiths, surahs }));

const FS = "node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-";
// The site's own prayer times, readable (the store reviews the code), and its cities.
await build({ entryPoints: [root("scripts/extension-prayer.ts")], outfile: root("extension/prayer.js"), bundle: true, format: "esm", target: "chrome123", charset: "utf8", logLevel: "warning", banner: { js: "// Built by scripts/build-extension.mjs from the site's code and adhan-js (MIT, data/LICENSE-adhan.txt). Don't edit." } });
copyFileSync(root("node_modules/adhan/LICENSE"), root("extension/data/LICENSE-adhan.txt"));
copyFileSync(root("public/data/cities.json"), root("extension/data/cities.json"));

// The MIT licence travels with the adhkar.
copyFileSync(root("src/data/adhkar/LICENSE-Seen-Arabic.txt"), root("extension/data/LICENSE-Seen-Arabic.txt"));
for (const f of ["arabic-400", "arabic-600", "latin-400", "latin-600"]) copyFileSync(root(`${FS}${f}-normal.woff2`), root(`extension/fonts/plex-${f}.woff2`));
copyFileSync(root("public/fonts/amiri-quran-arabic.woff2"), root("extension/fonts/amiri-quran.woff2"));

// The titles of the new tab page.
copyFileSync(root("node_modules/@fontsource/amiri/files/amiri-arabic-400-normal.woff2"), root("extension/fonts/amiri-400.woff2"));

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
const page = await browser.newPage();
const src = `data:image/png;base64,${readFileSync(root("public/icons/icon-512.png")).toString("base64")}`;
for (const size of [16, 32, 48, 128]) {
  // The store asks for 96px of artwork in the 128px icon, the rest left transparent.
  const art = size === 128 ? 96 : size;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}img{display:block;width:${art}px;height:${art}px;margin:${(size - art) / 2}px;border-radius:22%}</style><img src="${src}">`);
  await page.screenshot({ path: root(`extension/icons/icon-${size}.png`), omitBackground: true });
}
await browser.close();

const zip = root("rahiquna-extension.zip");
rmSync(zip, { force: true });
execFileSync("python3", ["-c", `import os,sys,zipfile
z=zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED)
for d,_,fs in os.walk("."):
    for f in sorted(fs):
        if f!="README.md": z.write(os.path.join(d,f))
z.close()`, zip], { cwd: root("extension") });
console.log(`✓ ${ayahs.length} ayahs (${DUA_AYAHS.length} of them duas), ${sunnah.length} sunnah duas, ${adhkar.length} adhkar, ${hadiths.length} hadiths → extension/ and rahiquna-extension.zip`);
