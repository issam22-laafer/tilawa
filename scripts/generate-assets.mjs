#!/usr/bin/env node
/**
 * Regenerates icons, favicon, OG image and (optionally) PWA screenshots from src/config/app.json,
 * so a rename never leaves an old name inside an image.
 *
 *   node scripts/generate-assets.mjs                      # icons + OG image
 *   node scripts/generate-assets.mjs --screenshots URL    # also manifest screenshots from a running build
 *
 * Needs a Chromium binary: set CHROME_PATH (defaults to /usr/bin/chromium).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { readTokens } from "./tokens.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const app = JSON.parse(readFileSync(join(ROOT, "src/config/app.json"), "utf8"));
const NM = join(ROOT, "node_modules/@fontsource");
const OUT = join(ROOT, "public");
const { light } = readTokens();
const PAPER = light.bg;
const INK = light.text;
const ACCENT = light.green;
const MUTED = light["text-2"];

const css = `
@font-face{font-family:Amiri;font-weight:700;src:url(file://${NM}/amiri/files/amiri-arabic-700-normal.woff2)}
@font-face{font-family:Plex;src:url(file://${NM}/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2)}
*{margin:0}html,body{width:100%;height:100%}
body{background:${PAPER};color:${INK};display:flex;align-items:center;justify-content:center;flex-direction:column;font-family:Amiri}`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/chromium" });
const tmp = join(tmpdir(), `app-assets-${process.pid}.html`);

async function shot(file, w, h, body) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  writeFileSync(tmp, `<html dir="rtl"><meta charset="utf-8"><style>${css}</style><body>${body}</body></html>`);
  await page.goto(`file://${tmp}`);
  await page.evaluate(() => document.fonts.ready);
  if (!(await page.evaluate(() => document.fonts.check("700 40px Amiri")))) throw new Error("Amiri did not load");
  await page.screenshot({ path: join(OUT, file) });
  await page.close();
}

// Name in Amiri 700 on paper, short accent rule under it. Maskable icons keep a wider safe zone.
const icon = (size, scale) =>
  `<div style="font-size:${size * scale}px;line-height:1;font-weight:700">${app.nameAr}</div>` +
  `<div style="width:${size * 0.18}px;height:${Math.max(2, size * 0.012)}px;background:${ACCENT};margin-top:${size * 0.07}px"></div>`;

mkdirSync(join(OUT, "icons"), { recursive: true });
await shot("icons/icon-192.png", 192, 192, icon(192, 0.36));
await shot("icons/icon-512.png", 512, 512, icon(512, 0.36));
await shot("icons/icon-maskable-192.png", 192, 192, icon(192, 0.26));
await shot("icons/icon-maskable-512.png", 512, 512, icon(512, 0.26));
await shot("icons/apple-touch-icon.png", 180, 180, icon(180, 0.34));
await shot("favicon-32.png", 32, 32, `<div style="font-size:30px;line-height:1;font-weight:700;transform:translateY(2px)">${[...app.nameAr][0]}</div>`);
await shot(
  "og-image.png",
  1200,
  630,
  `<div style="font-size:150px;line-height:1.1;font-weight:700">${app.nameAr}</div>
   <div style="width:120px;height:3px;background:${ACCENT};margin:36px 0 34px"></div>
   <div style="font-family:Plex;font-size:38px;color:${MUTED}">قراءة القرآن ومواقيت الصلاة، بلا تسجيل ولا إعلانات</div>`,
);
console.log("icons + og-image written");

const i = process.argv.indexOf("--screenshots");
if (i > 0) {
  const base = process.argv[i + 1];
  mkdirSync(join(OUT, "screenshots"), { recursive: true });
  const loc = { state: { current: { name: "الدار البيضاء", countryCode: "MA", lat: 33.58831, lng: -7.61138, timezone: "Africa/Casablanca", source: "manual" }, recent: [] }, version: 1 };
  for (const [file, vp, scale] of [["mobile.png", { width: 390, height: 844 }, 2], ["desktop.png", { width: 1440, height: 900 }, 1]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: scale, timezoneId: "Africa/Casablanca" });
    await ctx.addInitScript((l) => localStorage.setItem(`${l.slug}-location`, JSON.stringify(l.loc)), { slug: app.slug, loc });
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
