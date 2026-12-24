#!/usr/bin/env node
/** The real extension, photographed after every press of the tour: node promo/capture-tour.mjs en page|popup */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
const [, , lang, which] = process.argv;
const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const dir = root(`promo/build/tour-${lang}/`);
mkdirSync(dir, { recursive: true });
const ar = lang === "ar";
const place = { latin: "Casablanca", arabic: "الدار البيضاء", cc: "MA", lat: 33.58831, lng: -7.61138, tz: "Africa/Casablanca" };
const { ayahs, sunnah, hadiths } = JSON.parse(readFileSync(root("extension/data/items.json"), "utf8"));
const at = (h, m = 0, plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return d.setHours(h, m, 0, 0); };
const until = (weekday) => (weekday - new Date().getDay() + 7) % 7;
/** The numbers Math.random() must give for these items to be drawn. */
const drawn = (...ids) => [ayahs, [...ayahs.filter((x) => x.dua), ...sunnah], hadiths].map((pool, i) => (pool.findIndex((x) => x.id === ids[i]) + 0.5) / pool.length);
const DRAWS = [["13:28", "muslim-6904", "nawawi-13"], ["33:41", "abudawud-1522", "nawawi-16"], ["43:68", "muslim-6912", "nawawi-7"]];
const names = { ar: ["البريد", "الأخبار", "العمل"], en: ["Mail", "News", "Work"], fr: ["E-mail", "Actualités", "Travail"] };
const popup = which === "popup";
const profile = mkdtempSync(join(tmpdir(), "rahiquna-film-"));
const ctx = await chromium.launchPersistentContext(profile, { executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium", headless: false, viewport: popup ? { width: 380, height: 600 } : { width: 1440, height: 810 }, deviceScaleFactor: popup ? 4 : 8 / 3, permissions: ["clipboard-read", "clipboard-write"], args: ["--headless=new", "--mute-audio", `--disable-extensions-except=${root("extension")}`, `--load-extension=${root("extension")}`] });
ctx.setDefaultTimeout(15000);
const boxes = {}, texts = {};
try {
  const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
  const base = `chrome-extension://${worker.url().split("/")[2]}/`;
  const store = (values) => worker.evaluate((v) => chrome.storage.local.set(v), values);
  const start = (settings = {}, more = {}) => store({ settings: { place, theme: "light", language: lang, ...settings }, seen: [], listening: { s: 18, at: 372 }, saved: [], recent: [], tasbih: { phrase: 0, n: 27 }, counts: {}, sites: names[settings.language ?? lang].map((name, i) => ({ name, url: `https://${["mail", "news", "work"][i]}.example.com` })), ...more });
  /** A photograph, with where its named things are. */
  const shot = async (page, name, where = {}) => {
    await page.waitForTimeout(250);
    for (const [k, s] of Object.entries(where)) boxes[k] = await (typeof s === "string" ? page.locator(s).first() : s).boundingBox();
    await page.screenshot({ path: `${dir}${name}.jpg`, type: "jpeg", quality: 93 });
  };
  if (popup) {
    const open = async (tab, settings, more) => {
      await start(settings, more);
      const p = await ctx.newPage();
      await p.goto(`${base}popup.html?tab=${tab}`);
      await p.evaluate(() => document.fonts.ready);
      // Its lists are filled after it opens; before that there is nothing to scroll to.
      await p.waitForTimeout(600);
      return p;
    };
    const to = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s), m = e.closest("main"); m.scrollTop += e.getBoundingClientRect().top - m.getBoundingClientRect().top - 150; }, sel);
    const pickOf = async (p, id, value) => { await p.selectOption(id, value); await p.waitForTimeout(150); };

    // Prayer times
    let p = await open("prayer", { place: null });
    await shot(p, "city-0", { city: "#city" });
    await p.fill("#city", ar ? "الدار البي" : "Casabl");
    await p.waitForTimeout(500);
    await shot(p, "city-1", { found: "#cities button" });
    await p.locator("#cities button").first().click();
    await p.waitForTimeout(300);
    await shot(p, "times", { prayers: "#prayers", next: "#times .next", fajr: "#prayers .switch >> nth=0", isha: "#prayers .switch >> nth=4" });
    await p.locator("#prayers .switch").nth(1).click();
    await p.locator("#prayers .switch").nth(2).click();
    await shot(p, "alerts-0", { dhuhr: "#prayers .switch >> nth=1", asr: "#prayers .switch >> nth=2" });
    await p.locator("#prayers .switch").nth(1).click();
    await shot(p, "alerts-1");
    await p.locator("#prayers .switch").nth(2).click();
    await shot(p, "alerts-2");
    await to(p, "#before");
    await shot(p, "before-0", { before: "#before" });
    await p.click("#before");
    await shot(p, "before-1", { beforeList: "#picker", thirty: "#picker-list li >> nth=5" });
    await p.locator("#picker-list li").nth(5).click();
    await shot(p, "before-2", { method: "#method", school: "#school" });
    await p.click("#method");
    await shot(p, "method", { methodList: "#picker" });
    await p.keyboard.press("Escape");
    await p.click("#school");
    await shot(p, "school", { schoolList: "#picker" });
    await p.close();

    // Adhkar
    p = await open("settings", {});
    await to(p, "#evening");
    await shot(p, "when-0", { morning: "#morning", evening: "#evening" });
    await p.click("#morning");
    await shot(p, "when-1", { morningList: "#picker" });
    await p.close();
    p = await open("adhkar&which=morning", {});
    await shot(p, "adhkar-0", { progress: "#progress", which: "#which", dhikr: ".step >> nth=0", tapDhikr: ".step .count >> nth=0" });
    const cards = await p.evaluate(() => [...document.querySelectorAll(".step")].map((e) => Number(e.querySelector(".count").textContent.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)))));
    const i = Math.max(0, cards.indexOf(3));
    await p.evaluate((i) => { const e = document.querySelectorAll(".step")[i], m = e.closest("main"); m.scrollTop += e.getBoundingClientRect().top - m.getBoundingClientRect().top - 60; }, i);
    await shot(p, "adhkar-1", { card: `.step >> nth=${i}`, count: `.step .count >> nth=${i}` });
    for (let n = 0; n < 3; n++) { await p.locator(".step .count").nth(i).click(); await shot(p, `count-${n}`); }
    await p.evaluate(() => (document.querySelector("#adhkar").scrollTop = 0));
    for (let n = 0; n < 5; n++) { const c = p.locator(".step").nth(n); const all = c.locator(".all"); if (await all.isVisible().catch(() => false)) await all.click(); else if (n !== i) await c.locator(".count").click(); await p.waitForTimeout(80); }
    await p.evaluate(() => (document.querySelector("#adhkar").scrollTop = 0));
    await shot(p, "adhkar-2");
    await p.close();

    // What to receive
    p = await open("home", { sources: ["ayah"] }, { last: "13:28", saved: ["2:201", "abudawud-1522", "33:41"].filter((id) => [...ayahs, ...sunnah].some((x) => x.id === id)) });
    await shot(p, "kinds-1", { sources: "#sources", kind1: "#sources label >> nth=0", kind2: "#sources label >> nth=1", kind3: "#sources label >> nth=2", kind4: "#sources label >> nth=3", kind5: "#sources label >> nth=4" });
    for (const n of [1, 2, 3]) { await p.locator("#sources label").nth(n).click(); await shot(p, `kinds-${n + 1}`); }
    await store({ settings: { place, theme: "light", language: lang, sources: ["saved"] } });
    await p.reload();
    await shot(p, "kinds-5");
    await p.close();

    // How often, when not, and how
    p = await open("settings", {});
    await to(p, "#every");
    await shot(p, "every-0", { every: "#every" });
    await p.click("#every");
    await shot(p, "every-1", { everyList: "#picker", every15: "#picker-list li >> nth=0", every1440: "#picker-list li >> nth=7" });
    await p.locator("#picker-list li").nth(0).hover();
    await shot(p, "every-2");
    await p.locator("#picker-list li").nth(7).hover();
    await shot(p, "every-3");
    await p.locator("#picker-list li").nth(8).click();
    await p.fill("#custom", "45");
    await shot(p, "custom", { custom: "#custom", customRow: "#custom-row" });
    await p.keyboard.press("Tab");
    await shot(p, "quiet", { quiet: "#quiet + span", quietTimes: "#quiet-times", pauseHour: "#pauseHour", pauseDay: "#pauseDay", status: "#status" });
    await p.click("#pauseHour");
    await shot(p, "pause", { resume: "#resume" });
    await to(p, "#sticky");
    await shot(p, "sound-0", { silent: "#silent + span", sticky: "#sticky + span", key: "#key" });
    await p.locator("#silent").click();
    await shot(p, "sound-1");
    await p.locator("#sticky").click();
    await shot(p, "sound-2");
    await p.close();

    // The popup itself
    p = await open("home", {}, { last: "33:41", saved: ["13:28", "muslim-6904", "43:68"], recent: ["33:41", "abudawud-1522", "13:28", "muslim-6912", "43:68", "muslim-6904"] });
    await shot(p, "home-0", { cardHome: ".card", another: "#another", saveIt: "#save", copyIt: "#copy", openIt: "#open", sendIt: "#send", tabs: "nav" });
    await p.click("#save");
    await shot(p, "home-1");
    await p.click("#copy");
    await shot(p, "home-2");
    await p.waitForTimeout(1500);
    await shot(p, "home-3");
    await p.locator("nav [data-tab=saved]").click();
    await shot(p, "saved", { savedTab: "nav [data-tab=saved]", lists: "#lists", items: "#items", recentButton: "#lists [value=recent]" });
    await p.locator("#lists [value=recent]").click();
    await shot(p, "recent");
    for (const size of ["s", "m", "l"]) {
      await store({ settings: { place, theme: "light", language: lang, size } });
      await p.goto(`${base}popup.html?tab=home`);
      await p.evaluate(() => document.fonts.ready);
      await shot(p, `size-${size}`);
    }
    await p.goto(`${base}popup.html?tab=settings`);
    await shot(p, "looks", { size: "#size", theme: "#theme", language: "#language" });
    await p.click("#theme");
    await shot(p, "themes", { themeList: "#picker", autoTheme: "#picker-list li >> nth=0" });
    await p.keyboard.press("Escape");
    await to(p, "#newtab");
    await shot(p, "newtab-on", { newtab: "#newtab + span" });
    await p.locator("#newtab").click();
    await shot(p, "newtab-off");
    await p.close();
    // The words of the notifications, as core.js writes them.
    await start();
    p = await ctx.newPage();
    await p.goto(`${base}popup.html`);
    Object.assign(texts, await p.evaluate(async (language) => {
      const c = await import(chrome.runtime.getURL("core.js"));
      const s = await c.getSettings();
      await c.setLanguage(s);
      const card = async (id) => { const x = await c.itemById(id); return { title: c.titleOf(x), text: x.text, quran: !!x.surah }; };
      const { cityName, timesOn } = await import(chrome.runtime.getURL("prayer.js"));
      const asr = timesOn(s, Date.now()).find((x) => x.name === "Asr");
      return { ayah: await card("33:41"), dua: await card("abudawud-1522"), other: await card("43:68"), another: c.t("another"), save: c.t("save"), prayer: { title: c.t("prayerNow", c.t("Asr")), text: `${cityName(s.place, language)} · ${c.digits(asr.clock)}` }, soon: { title: c.t("prayerSoon", c.t("Asr"), c.digits(30)), text: `${cityName(s.place, language)} · ${c.digits(asr.clock)}` }, morning: { title: c.t("morningTitle"), text: c.t("adhkarTime") }, evening: { title: c.t("eveningTitle"), text: c.t("adhkarTime") } };
    }, lang));
  } else {
    const open = async ({ language = lang, time = at(16), draw = 0, more = {}, again = [], ...settings } = {}) => {
      await start({ language, ...settings }, more);
      const page = await ctx.newPage();
      await page.addInitScript((n) => { const list = [...n]; Math.random = () => list.shift() ?? 0.31; }, [...drawn(...DRAWS[draw]), ...again]);
      await page.clock.setFixedTime(time);
      await page.goto(`${base}newtab.html`);
      await page.waitForSelector("[data-ready]");
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(900);
      return page;
    };
    // The ayah and what can be done with it
    let page = await open({ again: [drawn("33:41")[0]] });
    await shot(page, "page-0", { sky: "#sky", ayah: "#ayah", ayahText: "#ayah .words p", ayahFoot: "#ayah .foot", ayahPlay: "#ayah [data-does=play]", ayahAgain: "#ayah [data-does=again]", dua: "#dua", hadith: "#hadith", readFull: "#hadith [data-does=more]", passages: "#passages", dock: "#dock", play: "#play", surah: "#surah", seek: "#seek", nextSurah: "#next-surah", reciter: "#reciter", listen: "#listen", adhkar: "#adhkar", tasbih: "#tasbih", tap: "#tap", phrase: "#phrase", weather: "#weather", monthOpen: "#month-open", theme: "#theme", toSaved: "#to-saved", settings: "#settings", nextIn: "#next", date: "#date", clock: "#clock", search: "#search", shortcuts: "#shortcuts", sitesOpen: "#sites-open" });
    await page.click("#ayah [data-does=play]");
    await page.waitForSelector("#ayah [data-does=play].pause");
    await shot(page, "ayah-play");
    await page.click("#ayah [data-does=play]");
    await page.click("#ayah [data-does=again]");
    await shot(page, "ayah-again", { againText: "#ayah .words p", againFoot: "#ayah .foot", ayahSave: "#ayah [data-does=save]", ayahCopy: "#ayah [data-does=copy]" });
    await page.click("#ayah [data-does=save]");
    await shot(page, "ayah-save");
    await page.click("#ayah [data-does=copy]");
    await page.locator("#ayah [data-does=copy].done").waitFor();
    await shot(page, "ayah-copy");
    await page.click("#hadith [data-does=more]");
    await shot(page, "reader", { reader: "#reader" });
    await page.locator("#reader .close").click();
    await page.click("#month-open");
    await shot(page, "month-0", { month: "#month", monthAfter: "#month-after", print: "#print" });
    await page.click("#month-after");
    await shot(page, "month-1");
    await page.locator("#month .close").click();
    await page.click("#weather");
    await shot(page, "week", { week: "#week" });
    await page.locator("#week .close").click();
    const query = { ar: "أفضل وقت للمراجعة", en: "best time to revise", fr: "bien réviser ses cours" }[lang];
    for (let n = 0; n <= 4; n++) { await page.fill("#query", query.slice(0, Math.round((query.length * n) / 4))); await shot(page, `search-${n}`, { find: "#find" }); }
    await page.fill("#query", "");
    await page.click("#sites-open");
    await shot(page, "sites-0", { sites: "#sites", siteForm: "#site-form" });
    await page.fill("#site-address", "wikipedia.org");
    await shot(page, "sites-1", { siteAdd: "#site-form button" });
    await page.locator("#site-form button").click();
    await shot(page, "sites-2");
    await page.locator("#sites .close").click();
    await shot(page, "sites-3", { shortcutsNow: "#shortcuts" });
    await page.close();
    for (const d of [1, 2]) { page = await open({ draw: d }); await shot(page, `page-${d}`); await page.close(); }
    for (const [n, day, hour] of [["kahf", 5, 10], ["fast", 0, 16]]) { page = await open({ time: at(hour, 0, until(day)) }); await shot(page, n, { [n]: "#today" }); await page.close(); }

    // Listening
    page = await open({});
    await page.click("#surah");
    await shot(page, "surah-0", { surahList: "#picker" });
    await page.locator("#picker input").fill(ar ? "الرحمن" : "rahm");
    await shot(page, "surah-1", { surahFound: "#picker-list li >> nth=0" });
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => /\/ [\d٠-٩]/.test(document.querySelector("#elapsed").textContent), null, { timeout: 20000 });
    await shot(page, "surah-2");
    for (const [n, v] of [250, 420, 610].entries()) { await page.evaluate((v) => { const s = document.querySelector("#seek"); s.value = v; s.dispatchEvent(new Event("input")); }, v); await page.waitForTimeout(700); await shot(page, `seek-${n}`); }
    const seek = await page.locator("#seek").boundingBox();
    [0.25, 0.42, 0.61].forEach((f, n) => (boxes[`seek${n}`] = { x: ar ? seek.x + seek.width * (1 - f) : seek.x + seek.width * f, y: seek.y + seek.height / 2, width: 0, height: 0 }));
    await page.click("#next-surah");
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => /\/ [\d٠-٩]/.test(document.querySelector("#elapsed").textContent), null, { timeout: 20000 });
    await shot(page, "after");
    await page.click("#play");
    await page.close();
    // A new tab goes on where the last one stopped.
    page = await open({ more: { listening: { s: 56, at: 262 } }, draw: 2 });
    await shot(page, "resume-0");
    await page.click("#play");
    await page.waitForFunction(() => /\/ [\d٠-٩]/.test(document.querySelector("#elapsed").textContent) && !/^[0٠]:/.test(document.querySelector("#elapsed").textContent), null, { timeout: 20000 });
    await shot(page, "resume-1");
    await page.click("#play");
    await page.click("#phrase");
    await shot(page, "phrases", { phraseList: "#picker", phrase5: "#picker-list li >> nth=4" });
    await page.locator("#picker-list li").nth(4).click();
    await shot(page, "phrase-0", { tasbih2: "#tasbih", tap2: "#tap" });
    for (let n = 1; n <= 3; n++) { await page.click("#tap"); await shot(page, `phrase-${n}`); }
    await page.close();

    // Its own look
    page = await open({ draw: 1 });
    await page.click("#settings");
    const frame = page.frameLocator("#frame");
    await frame.locator("#parts").waitFor();
    await page.waitForTimeout(700);
    await frame.locator("#newtab-settings").evaluate((e) => { const m = e.closest("main"); m.scrollTop += e.getBoundingClientRect().top - m.getBoundingClientRect().top - 20; });
    await shot(page, "parts-0", { panel: "#panel", parts: frame.locator("#parts"), partHadith: frame.locator("#parts label").nth(2), partListen: frame.locator("#parts label").nth(4), searchSwitch: frame.locator("#search + span") });
    await frame.locator("#parts label").nth(2).click();
    await shot(page, "parts-1");
    await frame.locator("#parts label").nth(4).click();
    await shot(page, "parts-2");
    await frame.locator("#parts label").nth(2).click();
    await frame.locator("#parts label").nth(4).click();
    await page.waitForTimeout(300);
    await shot(page, "hijri-0", { hijri: frame.locator("#hijri") });
    await frame.locator("#hijri").click();
    await shot(page, "hijri-1", { plusOne: frame.locator("#picker-list li").nth(3) });
    await frame.locator("#picker-list li").nth(3).click();
    await page.waitForTimeout(300);
    await shot(page, "hijri-2");
    await page.close();
    for (const [n, o] of Object.entries({ light: {}, dark: { theme: "dark" }, "in-ar": { language: "ar" }, "in-en": { language: "en" }, "in-fr": { language: "fr" }, "ar-western": { language: "ar", numbers: "western" } })) { page = await open(o); await shot(page, n); await page.close(); }
    page = await open({ draw: 2 });
    await ctx.setOffline(true);
    await page.evaluate(() => dispatchEvent(new Event("offline")));
    await page.waitForTimeout(400);
    await shot(page, "offline", { offline: "#offline" });
    await ctx.setOffline(false);
    await page.close();
  }
} finally {
  await ctx.close();
  rmSync(profile, { recursive: true, force: true });
}
writeFileSync(`${dir}boxes-${which}.json`, JSON.stringify({ boxes, texts }, null, 1));
console.log(lang, which, Object.keys(boxes).length, "boxes;", Object.entries(boxes).filter(([, b]) => !b).map(([k]) => k).join(" ") || "all found");
