#!/usr/bin/env node
/**
 * Fills extension/ (the Chrome extension) from the site's own data: npm run build:extension.
 * Writes data/items.json (ayahs and duas), the icons and the fonts, then rahiquna-extension.zip for the Chrome Web Store.
 * The rest of extension/ (manifest, background, popup, strings) is written by hand.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const json = (p) => JSON.parse(readFileSync(root(p), "utf8"));
for (const d of ["data", "icons", "fonts"]) mkdirSync(root(`extension/${d}`), { recursive: true });

/** Longer than this and a notification shows only the beginning. */
const MAX = 220;
/** Ayahs that hold a dua, each shown whole and as it is in the mushaf. */
const DUA_AYAHS =
  "2:127 2:201 2:250 3:8 3:16 3:53 3:147 3:191 3:193 3:194 7:23 7:126 7:151 11:47 14:35 14:40 14:41 17:24 17:80 18:10 20:114 21:83 21:87 21:89 23:29 23:97 23:109 23:118 25:65 25:74 26:83 27:19 28:16 28:21 28:24 37:100 59:10 60:5 66:11 71:28".split(" ");
/** Adhkar that are Quran recitation or an opening formula, not duas. */
const NOT_DUA = new Set([1, 2, 3, 4, 5, 6]);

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

const ayahs = json("src/data/hero-ayah-keys.json").map(ayah).filter((x) => x.text.length <= MAX);
const duas = [
  ...DUA_AYAHS.map(ayah),
  ...json("src/data/adhkar/morning-evening.json")
    .filter((x) => !NOT_DUA.has(x.order) && x.content.length <= 400)
    // when: 0 any time, 1 morning only, 2 evening only.
    .map((x) => ({ text: x.content, source: x.source_ar.replace(/^[،\s]+/, "").replace(/\s+/g, " ").trim(), when: x.type })),
];
for (const d of duas) if (!d.text || !(d.surah || d.source)) throw new Error(`dua without text or source: ${JSON.stringify(d)}`);
writeFileSync(root("extension/data/items.json"), JSON.stringify({ ayahs, duas }));

const FS = "node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-";
// The MIT licence travels with the adhkar.
copyFileSync(root("src/data/adhkar/LICENSE-Seen-Arabic.txt"), root("extension/data/LICENSE-Seen-Arabic.txt"));
for (const f of ["arabic-400", "arabic-600", "latin-400", "latin-600"]) copyFileSync(root(`${FS}${f}-normal.woff2`), root(`extension/fonts/plex-${f}.woff2`));
copyFileSync(root("public/fonts/amiri-quran-arabic.woff2"), root("extension/fonts/amiri-quran.woff2"));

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
console.log(`✓ ${ayahs.length} ayahs, ${duas.length} duas → extension/ and rahiquna-extension.zip`);
