#!/usr/bin/env node
/** The real extension, photographed at 3840 × 2160 in every state the film shows: node promo/capture.mjs en */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
const lang = process.argv[2];
const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const dir = root(`promo/build/shots-${lang}/`);
mkdirSync(dir, { recursive: true });
const place = { latin: "Casablanca", arabic: "الدار البيضاء", cc: "MA", lat: 33.58831, lng: -7.61138, tz: "Africa/Casablanca" };
const { ayahs, sunnah, hadiths } = JSON.parse(readFileSync(root("extension/data/items.json"), "utf8"));
const drawn = (...ids) => [ayahs, [...ayahs.filter((x) => x.dua), ...sunnah], hadiths].map((pool, i) => (pool.findIndex((x) => x.id === ids[i]) + 0.5) / pool.length);
const DRAWN = drawn("13:28", "muslim-6904", "nawawi-13");
const FRESH = [["33:41", "abudawud-1522", "nawawi-16"], ["43:68", "muslim-6912", "nawawi-7"]];
const at = (h, m = 0) => new Date().setHours(h, m, 0, 0);
const names = { ar: ["البريد", "الأخبار", "العمل"], en: ["Mail", "News", "Work"], fr: ["E-mail", "Actualités", "Travail"] };
const day = new Date(at(12)).toISOString().slice(0, 10);
const profile = mkdtempSync(join(tmpdir(), "rahiquna-film-"));
const ctx = await chromium.launchPersistentContext(profile, { executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium", headless: false, viewport: { width: 1440, height: 810 }, deviceScaleFactor: 8 / 3, args: ["--headless=new", "--mute-audio", `--disable-extensions-except=${root("extension")}`, `--load-extension=${root("extension")}`] });
ctx.setDefaultTimeout(20000);
const boxes = {};
try {
  const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
  const base = `chrome-extension://${worker.url().split("/")[2]}/`;
  const set = (settings, more = {}) => worker.evaluate(([s, m]) => chrome.storage.local.set({ settings: s, ...m }), [{ place, theme: "light", ...settings }, more]);
  const weather = (time) => ({ id: `${place.lat},${place.lng}`, at: time, now: { t: 21, feels: 21, code: 0, day: true }, days: [{ date: day, code: 0, max: 21, min: 12, rain: 0 }] });
  const open = async (l, theme, time, more = {}, numbers = DRAWN) => {
    await set({ language: l, theme }, { seen: [], listening: { s: 18, at: 0 }, saved: [], tasbih: { phrase: 0, n: 27 }, counts: {}, weather: weather(time), sites: names[l].map((name, i) => ({ name, url: `https://example.com/${i}` })), ...more });
    const page = await ctx.newPage();
    await page.addInitScript((n) => { const list = [...n]; Math.random = () => list.shift() ?? 0; }, numbers);
    await page.clock.setFixedTime(time);
    await page.goto(`${base}newtab.html`);
    await page.waitForSelector("[data-ready]");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    return page;
  };
  const shot = (page, name, clip) => page.screenshot({ path: `${dir}${name}.jpg`, type: "jpeg", quality: 94, ...(clip && { clip }) });
  const box = async (page, key, selector) => (boxes[key] = await page.locator(selector).first().boundingBox());

  // Other draws of the page, and the words a notification shows.
  for (const [i, ids] of FRESH.entries()) {
    const p = await open(lang, "light", at(16), {}, drawn(...ids));
    await shot(p, `fresh-${i}`);
    if (!i) {
      const texts = await p.evaluate(async (ids) => {
        const c = await import(chrome.runtime.getURL("core.js"));
        await c.setLanguage(await c.getSettings());
        const card = async (id) => { const x = await c.itemById(id); return { title: c.titleOf(x), text: x.text }; };
        return { ayah: await card(ids[0]), dua: await card(ids[1]), another: c.t("another"), save: c.t("save"), every: c.t("every"), choices: [15, 30, 60, 120].map((m) => c.t(`every${m}`)) };
      }, ids);
      writeFileSync(`${dir}texts.json`, JSON.stringify(texts, null, 1));
    }
    await p.close();
  }
  if (process.argv[3] === "fresh") process.exitCode = 0;
  else {
  const page = await open(lang, "light", at(16));
  await shot(page, "main");
  for (const [k, s] of Object.entries({ sky: "#sky", clock: "#clock", ayah: "#ayah", ayahText: "#ayah .words p", dua: "#dua", hadith: "#hadith", passages: "#passages", dock: "#dock", listen: "#listen", play: "#play", seek: "#seek", reciter: "#reciter", adhkar: "#adhkar", tasbih: "#tasbih", tap: "#tap", monthOpen: "#month-open", theme: "#theme", tools: ".tools", search: "#search" })) await box(page, k, s);
  // The sun over the day.
  const N = 90;
  boxes.suns = N;
  for (let i = 0; i < N; i++) {
    await page.clock.setFixedTime(at(5, 40) + (i / (N - 1)) * (15 * 3_600_000));
    await page.evaluate(() => dispatchEvent(new Event("resize")));
    await page.waitForTimeout(i ? 25 : 200);
    await page.evaluate(() => { const f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date()); const ar = document.documentElement.lang === "ar"; document.getElementById("clock").textContent = ar ? f.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : f; });
    await shot(page, `sun-${i}`, { ...boxes.sky, x: 0, width: 1440 });
  }
  await page.close();

  const month = await open(lang, "light", at(16));
  await month.click("#month-open");
  await month.waitForTimeout(300);
  await box(month, "month", "#month");
  await shot(month, "month", boxes.month);
  await month.close();

  // The player playing, and the tasbih reaching its count.
  const play = await open(lang, "light", at(16));
  await play.click("#play");
  await play.waitForFunction(() => !document.getElementById("seek").disabled, null, { timeout: 20000 });
  for (let i = 0; i <= 8; i++) {
    await play.evaluate((i) => { const s = document.getElementById("seek"); s.value = 120 + i * 14; s.dispatchEvent(new Event("input")); }, i);
    await play.waitForTimeout(350);
    await shot(play, `playing-${i}`, boxes.dock);
  }
  for (let n = 27; n <= 33; n++) {
    await worker.evaluate((n) => chrome.storage.local.set({ tasbih: { phrase: 0, n } }), n);
    await play.waitForTimeout(200);
    await box(play, "tapNow", "#tasbih");
    await shot(play, `tap-${n}`, { x: boxes.tasbih.x - 6, y: boxes.dock.y + 2, width: boxes.tasbih.width + 12, height: boxes.dock.height - 4 });
  }
  await play.close();

  const voices = await open(lang, "light", at(16));
  await voices.click("#reciter");
  const field = voices.frameLocator("#frame").locator("#reciter");
  await field.waitFor({ state: "attached" });
  await voices.waitForTimeout(700);
  await field.click();
  await voices.waitForTimeout(400);
  await box(voices, "panel", "#panel");
  await shot(voices, "voices");
  // The whole list, scrolled.
  const list = voices.frameLocator("#frame").locator("#picker-list");
  boxes.list = await list.boundingBox();
  boxes.listSteps = 30;
  const far = await list.evaluate((e) => e.scrollHeight - e.clientHeight);
  for (let i = 0; i < 30; i++) {
    await list.evaluate((e, y) => (e.scrollTop = y), (far * i) / 29);
    await voices.waitForTimeout(40);
    await shot(voices, `list-${i}`, boxes.list);
  }
  await voices.close();

  for (const [l, theme] of [["ar", "light"], ["en", "light"], ["fr", "light"], [lang, "dark"]]) {
    const p = await open(l, theme, at(16));
    await shot(p, `${theme}-${l}`);
    await p.close();
  }
  writeFileSync(`${dir}boxes.json`, JSON.stringify(boxes, null, 1));
  }
} finally {
  await ctx.close();
  rmSync(profile, { recursive: true, force: true });
}
console.log(lang, Object.keys(boxes).length, "boxes");
