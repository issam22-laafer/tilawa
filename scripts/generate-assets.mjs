#!/usr/bin/env node
/**
 * Renders the PNG icons, favicon.ico and the OG image from the brand kit's logo files (public/brand/*.svg,
 * copied verbatim from the Rahiquna design kit) and src/config/brand.ts, so no image ever carries an old name.
 *
 *   npm run assets                                        # icons + favicon.ico + OG image
 *   npm run assets -- --screenshots http://localhost:4173 # also the manifest screenshots from a running build
 *
 * Uses installed Chrome (playwright-core, channel "chrome"); set CHROME_PATH to use another Chromium.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { readTokens } from "./tokens.mjs";
import { BRAND } from "../src/config/brand.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const NM = pathToFileURL(join(ROOT, "node_modules/@fontsource")).href;
const OUT = join(ROOT, "public");
const svg = (name) => readFileSync(join(OUT, "brand", name), "utf8");
const { light } = readTokens();

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
const tmp = join(tmpdir(), `rahiquna-assets-${process.pid}.html`);

async function render(w, h, body, { transparent = false, css = "" } = {}) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  writeFileSync(
    tmp,
    `<html dir="rtl"><meta charset="utf-8"><style>
@font-face{font-family:Amiri;font-weight:700;src:url(${NM}/amiri/files/amiri-arabic-700-normal.woff2)}
@font-face{font-family:Plex;src:url(${NM}/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2);unicode-range:U+0600-06FF,U+FB50-FDFF,U+FE70-FEFF}
@font-face{font-family:Plex;src:url(${NM}/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-400-normal.woff2)}
*{margin:0}html,body{width:100%;height:100%;background:${transparent ? "transparent" : light.bg}}
body{display:flex;align-items:center;justify-content:center}svg{display:block;width:100%;height:100%}${css}</style><body>${body}</body></html>`,
  );
  await page.goto(pathToFileURL(tmp).href);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ omitBackground: transparent });
  await page.close();
  return png;
}

// The app icon as drawn in the kit (22% radius) for "any"; full-bleed square (the mark stays in the central 80%)
// for maskable and iOS, which apply their own mask and would show the rounded corners as black.
const appIcon = svg("rahiquna-app-icon.svg");
const fullBleed = appIcon.replace(/rx="\d+"/, 'rx="0"');
const write = (file, buf) => writeFileSync(join(OUT, file), buf);

mkdirSync(join(OUT, "icons"), { recursive: true });
for (const s of [192, 512]) {
  write(`icons/icon-${s}.png`, await render(s, s, appIcon, { transparent: true }));
  write(`icons/icon-maskable-${s}.png`, await render(s, s, fullBleed));
}
write("icons/apple-touch-icon.png", await render(180, 180, fullBleed));

// For search results: Google doesn't read SVG and wants more than 48px. The app icon with a larger, bolder mark, so it
// stays readable at 18px on light and dark.
const searchIcon = appIcon.replace("translate(96 96) scale(5)", "translate(32 32) scale(7)").replace('stroke-width="2.6"', 'stroke-width="3.8"');
if (!searchIcon.includes("scale(7)") || !searchIcon.includes("3.8")) throw new Error("rahiquna-app-icon.svg changed: update searchIcon");
write("icons/favicon-192.png", await render(192, 192, searchIcon, { transparent: true }));

// favicon.ico: PNG entries (16, 32, 48) of the favicon mark on transparent, in one ICO container.
const sizes = [16, 32, 48];
const pngs = [];
for (const s of sizes) pngs.push(await render(s, s, svg("rahiquna-favicon.svg"), { transparent: true }));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4); // colour planes
  header.writeUInt16LE(32, e + 6); // bits per pixel
  header.writeUInt32LE(pngs[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += pngs[i].length;
});
write("favicon.ico", Buffer.concat([header, ...pngs]));

// OG image (1200×630): the ink mark before the wordmark (gap 0.4× the text), the tagline under it, on paper.
write(
  "og-image.png",
  await render(
    1200,
    630,
    `<div style="display:flex;flex-direction:column;align-items:center">
       <div style="display:flex;align-items:center;gap:${Math.round(150 * 0.4)}px">
         <div style="width:165px;height:165px">${svg("rahiquna-mark-ink.svg")}</div>
         <div style="font-family:Amiri;font-weight:700;font-size:150px;line-height:1.1;color:${light.text}">${BRAND.nameAr}</div>
       </div>
       <div style="font-family:Plex;font-size:36px;color:${light["text-2"]};margin-top:40px">${BRAND.taglineAr}</div>
       <div style="font-family:Plex;font-size:26px;color:${light.green};margin-top:18px" dir="ltr">${BRAND.domain}</div>
     </div>`,
  ),
);
console.log("icons, favicon.ico and og-image written");

const i = process.argv.indexOf("--screenshots");
if (i > 0) {
  const base = process.argv[i + 1];
  mkdirSync(join(OUT, "screenshots"), { recursive: true });
  const loc = { state: { current: { name: "الدار البيضاء", countryCode: "MA", lat: 33.58831, lng: -7.61138, timezone: "Africa/Casablanca", source: "manual" }, recent: [] }, version: 1 };
  for (const [file, vp, scale] of [["mobile.png", { width: 390, height: 844 }, 2], ["desktop.png", { width: 1440, height: 900 }, 1]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: scale, timezoneId: "Africa/Casablanca" });
    await ctx.addInitScript((l) => localStorage.setItem(`${l.prefix}-location`, JSON.stringify(l.loc)), { prefix: BRAND.storagePrefix, loc });
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(OUT, "screenshots", file) });
    await ctx.close();
  }
  console.log("screenshots written");
}
await browser.close();
