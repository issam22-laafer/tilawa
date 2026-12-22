#!/usr/bin/env node
/**
 * Draws the Chrome Web Store images (docs/chrome-store/) from the extension's real popup: node scripts/extension-screenshots.mjs.
 * Needs a Chromium that loads unpacked extensions from the command line (Google Chrome no longer does): CHROME_PATH.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const data = (p, mime) => `data:${mime};base64,${readFileSync(root(p)).toString("base64")}`;
const CAPTIONS = {
  ar: [["آية أو دعاء، كل مدة تختارها", "يصلك في إشعار، ويعمل دون إنترنت"], ["أدعية من القرآن والسنة", "أدعية السنة من الأحاديث الصحيحة فقط"], ["احفظ ما يعجبك", "وارجع إليه متى شئت"], ["كل شيء كما تحب", "المدة ووقت الهدوء واللغة والمظهر"]],
  en: [["An ayah or dua, as often as you choose", "It arrives as a notification and works offline"], ["Duas from the Quran and the Sunnah", "Sunnah duas from sahih hadiths only"], ["Save the ones you love", "And come back to them at any time"], ["Set it up your way", "Interval, quiet hours, language and theme"]],
  fr: [["Un verset ou une doua, à votre rythme", "En notification, même hors ligne"], ["Douas du Coran et de la Sunna", "Celles de la Sunna, de hadiths sahih seulement"], ["Gardez vos préférés", "Et retrouvez-les à tout moment"], ["Tout se règle", "Fréquence, heures calmes, langue et thème"]],
};
const SCENES = [
  { theme: "light", tab: "home", last: "2:201" },
  { theme: "dark", tab: "home", last: "muslim-6903" },
  { theme: "light", tab: "saved", last: "2:201" },
  { theme: "dark", tab: "settings", last: "2:201" },
];
const fonts = ["arabic", "latin"].flatMap((s) => [400, 600].map((w) => `@font-face{font-family:P${s};font-weight:${w};src:url(${data(`extension/fonts/plex-${s}-${w}.woff2`, "font/woff2")})}`)).join("");

const profile = mkdtempSync(join(tmpdir(), "rahiquna-store-"));
const ctx = await chromium.launchPersistentContext(profile, {
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
  headless: false,
  deviceScaleFactor: 2,
  args: ["--headless=new", `--disable-extensions-except=${root("extension")}`, `--load-extension=${root("extension")}`],
});
try {
  const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
  const popup = await ctx.newPage();
  const poster = await ctx.newPage();
  await popup.setViewportSize({ width: 380, height: 600 });
  await poster.setViewportSize({ width: 1280, height: 800 });
  const url = `chrome-extension://${worker.url().split("/")[2]}/popup.html`;
  await popup.goto(url);
  for (const [lang, captions] of Object.entries(CAPTIONS))
    for (const [i, scene] of SCENES.entries()) {
      const dark = scene.theme === "dark";
      await popup.evaluate(({ lang, scene }) => {
        localStorage.setItem("theme", scene.theme);
        return chrome.storage.local.set({ settings: { language: lang, theme: scene.theme }, last: scene.last, saved: ["2:201", "muslim-6904", "18:10", "3:8", "25:74", "20:114"] });
      }, { lang, scene });
      await popup.goto(url);
      await popup.waitForSelector("#ref:not(:empty)");
      await popup.click(`nav [data-tab=${scene.tab}]`);
      await popup.mouse.move(0, 0);
      await popup.waitForTimeout(350);
      const shot = (await popup.screenshot()).toString("base64");
      await poster.setContent(`<html dir="${lang === "ar" ? "rtl" : "ltr"}"><style>${fonts}*{box-sizing:border-box;margin:0}
body{width:1280px;height:800px;display:flex;align-items:center;justify-content:space-between;padding:0 100px;background:${dark ? "#1b2a23" : "#d8e0da"};color:${dark ? "#ece6d9" : "#1e1c18"};font-family:Platin,Parabic}
div{width:560px}h1{font-size:52px;line-height:1.35;font-weight:600}p{margin-top:20px;font-size:25px;line-height:1.6;color:${dark ? "#a49d8f" : "#5c554b"}}
.logo{display:block;width:72px;margin-bottom:28px}.shot{width:450px;border-radius:18px;border:1px solid ${dark ? "#2b2925" : "#d9d0bf"}}</style>
<body><div><img class="logo" src="${data("public/icons/icon-192.png", "image/png")}"><h1>${captions[i][0]}</h1><p>${captions[i][1]}</p></div><img class="shot" src="data:image/png;base64,${shot}"></body></html>`);
      await poster.evaluate(() => document.fonts.ready);
      await poster.screenshot({ path: root(`docs/chrome-store/screenshot-${lang}-${i + 1}.jpg`), type: "jpeg", quality: 95, scale: "css" });
    }
} finally {
  await ctx.close();
  rmSync(profile, { recursive: true, force: true });
}
console.log("docs/chrome-store: 4 screenshots in each language");
