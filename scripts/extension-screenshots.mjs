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
/** For the four popup images; the first image is the new tab page itself. */
const CAPTIONS = {
  ar: [["آية أو دعاء، كل مدة تختارها", "يصلك في إشعار، ويعمل دون إنترنت"], ["مواقيت الصلاة في مدينتك", "مع تنبيه عند دخول الوقت أو قبله"], ["أذكار الصباح والمساء", "تذكير في وقتها، وعدّاد لكل ذكر"], ["كل شيء كما تحب", "اللغة والأرقام والمظهر والقارئ وما يظهر في الصفحة"]],
  en: [["An ayah or dua, as often as you choose", "It arrives as a notification and works offline"], ["Prayer times for your city", "With an alert on time, or a little before"], ["Morning and evening adhkar", "A reminder at their time, and a counter for each"], ["Set it up your way", "Language, theme, reciter, and what the page shows"]],
  fr: [["Un verset ou une doua, à votre rythme", "En notification, même hors ligne"], ["Les heures de prière de votre ville", "Avec une alerte à l’heure, ou un peu avant"], ["Adhkar du matin et du soir", "Un rappel à leur moment, un compteur pour chacun"], ["Tout se règle", "Langue, thème, récitateur et contenu de la page"]],
};
const CASABLANCA = { latin: "Casablanca", arabic: "الدار البيضاء", cc: "MA", lat: 33.58831, lng: -7.61138, tz: "Africa/Casablanca" };
/** The new tab page in mid-afternoon, on a clear day, whenever this runs. */
const AFTERNOON = new Date().setHours(16, 0, 0, 0);
const WEATHER = { id: `${CASABLANCA.lat},${CASABLANCA.lng}`, at: AFTERNOON, now: { t: 21, feels: 21, code: 0, day: true }, days: [{ date: new Date(AFTERNOON).toISOString().slice(0, 10), code: 0, max: 21, min: 12, rain: 0 }] };
const SITES = { ar: ["البريد", "الأخبار", "العمل"], en: ["Mail", "News", "Work"], fr: ["E-mail", "Actualités", "Travail"] };
const SCENES = [
  { theme: "light", tab: "home" },
  { theme: "dark", tab: "prayer" },
  { theme: "light", tab: "adhkar" },
  { theme: "dark", tab: "settings" },
];
const { ayahs, sunnah, hadiths } = JSON.parse(readFileSync(root("extension/data/items.json"), "utf8"));
const DRAWN = [[ayahs, "13:28"], [[...ayahs.filter((x) => x.dua), ...sunnah], "muslim-6904"], [hadiths, "nawawi-13"]].map(([pool, id]) => (pool.findIndex((x) => x.id === id) + 0.5) / pool.length);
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
  for (const [lang, captions] of Object.entries(CAPTIONS)) {
    const tab = await ctx.newPage();
    await tab.setViewportSize({ width: 1280, height: 800 });
    // The page draws at random: these numbers make it draw the three above.
    await tab.addInitScript((numbers) => (Math.random = () => numbers.shift() ?? 0), DRAWN);
    await tab.clock.setFixedTime(AFTERNOON);
    const sites = SITES[lang].map((name, i) => ({ name, url: `https://example.com/${i}` }));
    await popup.evaluate(({ lang, place, weather, sites }) => {
      localStorage.setItem("theme", "light");
      return chrome.storage.local.set({ settings: { language: lang, theme: "light", place }, seen: [], listening: { s: 18, at: 0 }, saved: [], weather, sites });
    }, { lang, place: CASABLANCA, weather: WEATHER, sites });
    await tab.goto(url.replace("popup", "newtab"));
    await tab.waitForSelector("[data-ready]");
    await tab.waitForSelector("#weather b");
    await tab.evaluate(() => document.fonts.ready);
    await tab.screenshot({ path: root(`docs/chrome-store/screenshot-${lang}-1.jpg`), type: "jpeg", quality: 95, scale: "css" });
    await tab.close();
    for (const [i, scene] of SCENES.entries()) {
      const dark = scene.theme === "dark";
      await popup.evaluate(({ lang, scene, place }) => {
        localStorage.setItem("theme", scene.theme);
        return chrome.storage.local.set({ settings: { language: lang, theme: scene.theme, place }, last: "2:201", saved: ["2:201", "muslim-6904", "18:10", "3:8", "25:74", "20:114"] });
      }, { lang, scene, place: CASABLANCA });
      await popup.goto(url);
      await popup.waitForSelector("#ref:not(:empty)");
      await popup.click(`nav [data-tab=${scene.tab}]`);
      if (scene.tab === "adhkar") await popup.click("#which [value=morning]");
      await popup.mouse.move(0, 0);
      await popup.waitForTimeout(350);
      const shot = (await popup.screenshot()).toString("base64");
      await poster.setContent(`<html dir="${lang === "ar" ? "rtl" : "ltr"}"><style>${fonts}*{box-sizing:border-box;margin:0}
body{width:1280px;height:800px;display:flex;align-items:center;justify-content:space-between;padding:0 100px;background:${dark ? "#1b2a23" : "#d8e0da"};color:${dark ? "#ece6d9" : "#1e1c18"};font-family:Platin,Parabic}
div{width:560px}h1{font-size:52px;line-height:1.35;font-weight:600}p{margin-top:20px;font-size:25px;line-height:1.6;color:${dark ? "#a49d8f" : "#5c554b"}}
.logo{display:block;width:72px;margin-bottom:28px}.shot{width:450px;border-radius:18px;border:1px solid ${dark ? "#2b2925" : "#d9d0bf"}}</style>
<body><div><img class="logo" src="${data("public/icons/icon-192.png", "image/png")}"><h1>${captions[i][0]}</h1><p>${captions[i][1]}</p></div><img class="shot" src="data:image/png;base64,${shot}"></body></html>`);
      await poster.evaluate(() => document.fonts.ready);
      await poster.screenshot({ path: root(`docs/chrome-store/screenshot-${lang}-${i + 2}.jpg`), type: "jpeg", quality: 95, scale: "css" });
    }
  }
} finally {
  await ctx.close();
  rmSync(profile, { recursive: true, force: true });
}
console.log("docs/chrome-store: 5 screenshots in each language");
