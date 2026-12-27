#!/usr/bin/env node
/** The Quran section of the site, photographed after every press of its film: node promo/capture-quran.mjs http://localhost:4199 [groups] */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
const [, , base = "https://www.rahiquna.com", ...only] = process.argv;
/** The reel has photographs of its own, of a taller window: … capture-quran.mjs <address> reel */
const listening = only[0]?.startsWith("listen-"), fresh = only[0]?.startsWith("new-"), upright = only[0]?.startsWith("reel") || listening || fresh, dir = fileURLToPath(new URL(`build/${fresh ? "reel-new" : listening ? "reel-listen" : upright ? "reel" : "quran"}-ar/`, import.meta.url));
mkdirSync(dir, { recursive: true });
const DAY = 86_400_000, now = Date.now();
const mark = (key, days) => ({ key, at: now - days * DAY, collection: "default" });
/** Someone who has been reading for a while. */
const LIBRARY = {
  lastRead: { surah: 67, ayah: 12, juz: 29, page: 563, at: now - 3e6 },
  progress: { 2: 160, 18: 45, 67: 12 },
  bookmarks: [mark("94:5", 0.1), mark("55:13", 1), mark("112:1", 2), mark("93:5", 3), mark("108:1", 4)],
  collections: ["default", "للحفظ"],
};
const seedOf = (settings = {}, library = {}) => ({
  "rahiquna-pwa": { state: { installedHere: true, installPromptUntil: 4e12 }, version: 2 },
  "rahiquna-library": { state: { ...LIBRARY, ...library }, version: 2 },
  "rahiquna-settings": { state: { theme: "light", lang: "ar", ...settings }, version: 1 },
  "rahiquna-player": { state: { reciterId: "qdc-6" }, version: 1 },
});
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium", args: ["--mute-audio", "--autoplay-policy=no-user-gesture-required", ...(fresh ? ["--lang=ar"] : [])], ...(fresh ? { env: { ...process.env, LANGUAGE: "ar", LANG: "ar_MA.UTF-8", LC_ALL: "ar_MA.UTF-8" } } : {}) });
let boxes, urls, seqs;
const btn = (p, name, exact = false) => p.getByRole("button", { name, exact }).first();
const wait = (p, ms) => p.waitForTimeout(ms);
const visit = async (settings, library) => {
  const c = await browser.newContext({ ...(upright ? { viewport: { width: 1080, height: 1160 }, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 810 }, deviceScaleFactor: 8 / 3 }), locale: "ar", timezoneId: "Africa/Casablanca", colorScheme: "light", permissions: ["clipboard-read", "clipboard-write"] });
  c.setDefaultTimeout(7000);
  await c.addInitScript((s) => { for (const [k, v] of Object.entries(s)) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v)); }, seedOf(settings, library));
  const p = await c.newPage();
  await p.goto(`${base}/quran`);
  return p;
};
const open = async (p, path) => { await p.goto(base + path); await p.locator("main h1").first().waitFor(); await p.evaluate(() => document.fonts.ready); await wait(p, 1300); };
/** Verses that the edges of the screen would cut in two are left out of the photograph. */
const tidy = (p) => p.evaluate(() => {
  const bar = document.querySelector("[aria-label^='فتح المشغل']")?.getBoundingClientRect(), bottom = bar ? bar.top - 12 : innerHeight;
  const tools = [...document.querySelectorAll("[role=radio]")].find((e) => e.innerText.includes("آية بآية"))?.getBoundingClientRect();
  const top = scrollY > 40 && tools ? tools.bottom + 6 : 0;
  const gone = (e) => { e.style.transition = "none"; e.style.opacity = 0; e.dataset.gone = 1; };
  for (const e of document.querySelectorAll("main [data-key]")) { const r = e.getBoundingClientRect(); if (r.height < 420 && ((r.top < bottom && r.bottom > bottom + 14) || (r.top < top - 4 && r.bottom > top))) { gone(e); } }
  // A page of the mushaf that is only begun, under one that is whole.
  const pages = [...document.querySelectorAll("main section[data-page]")].map((e) => [e, e.getBoundingClientRect()]);
  if (pages.some(([, r]) => r.top >= top && r.bottom <= bottom)) for (const [e, r] of pages) if (r.bottom > bottom || r.top < top) gone(e);
});
const untidy = (p) => p.evaluate(() => document.querySelectorAll("[data-gone]").forEach((e) => ((e.style.opacity = ""), (e.style.transition = ""), delete e.dataset.gone)));
/** Where some words of an element are written. */
const words = (loc, text) => loc.evaluate((root, text) => {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let all = "", nodes = [];
  while (w.nextNode()) { nodes.push([all.length, w.currentNode]); all += w.currentNode.data; }
  const i = all.indexOf(text);
  if (i < 0) throw new Error(`no "${text}" in "${all}"`);
  const at = (k) => { const [o, n] = nodes.findLast(([o]) => o <= k); return [n, k - o]; }, r = document.createRange();
  r.setStart(...at(i)); const [n, o] = at(i + text.length - 1); r.setEnd(n, o + 1);
  const b = r.getBoundingClientRect();
  return { x: b.x, y: b.y, width: b.width, height: b.height };
}, text);
const around = (...b) => { const x = Math.min(...b.map((r) => r.x)), y = Math.min(...b.map((r) => r.y)); return { x, y, width: Math.max(...b.map((r) => r.x + r.width)) - x, height: Math.max(...b.map((r) => r.y + r.height)) - y }; };
/** A photograph, with where its named things are. */
const snap = async (p, name, where = {}, { calm = 350, neat = true } = {}) => {
  await wait(p, calm);
  await p.evaluate(() => /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || document.activeElement?.blur());
  if (neat) await tidy(p);
  for (const [k, s] of Object.entries(where)) {
    const b = typeof s?.then === "function" ? await s : s.x !== undefined ? s : await (typeof s === "string" ? p.locator(s).first() : s).boundingBox().catch(() => null);
    if (b) boxes[k] = b; else console.log(`   no box ${k} (${name})`);
  }
  // A dialog is as tall as what is in it: each photograph has its own.
  const open = await p.locator("[role=dialog]").last().boundingBox({ timeout: 100 }).catch(() => null);
  if (open) boxes[`@${name}`] = open;
  // The reel's camera is close: the verses behind a large dialog would be cut by the frame, so they are out of focus.
  const soft = (on) => upright && open?.width > 350 && !name.endsWith("menu") && p.evaluate((f) => (document.querySelector("main").style.filter = f), on ? "blur(7px)" : "");
  await soft(true);
  await p.screenshot({ path: `${dir}${name}.jpg`, type: "jpeg", quality: 92 });
  await soft(false);
  urls[name] = decodeURI(new URL(p.url()).pathname);
  if (neat) await untidy(p);
};
/** A scroll, frame by frame: slow at both ends, or steady. */
const scroll = async (p, name, by, n, steady = false) => {
  const from = await p.evaluate(() => scrollY);
  await p.addStyleTag({ content: "html { scroll-behavior: auto !important }" });
  for (let i = 0; i < n; i++) {
    const q = i / (n - 1), e = steady ? q : q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2;
    await p.evaluate((y) => scrollTo(0, y), from + by * e);
    await wait(p, 40);
    await p.screenshot({ path: `${dir}${name}-${i}.jpg`, type: "jpeg", quality: 86 });
  }
  seqs[name] = { n };
  urls[name] = decodeURI(new URL(p.url()).pathname);
};
/** What is recited, as it goes: a photograph as often as possible, each with its time. */
const watch = async (p, name, seconds) => {
  const t0 = Date.now(), at = [], ayahs = [];
  for (let i = 0; Date.now() - t0 < seconds * 1000; i++) {
    if (upright) { await untidy(p); await tidy(p); }
    at.push((Date.now() - t0) / 1000);
    await p.screenshot({ path: `${dir}${name}-${i}.jpg`, type: "jpeg", quality: 86 });
    ayahs.push(await p.evaluate(() => document.querySelector("[aria-label^='فتح المشغل']")?.innerText.replace(/\s+/g, " ").slice(0, 14)));
  }
  if (upright) await untidy(p);
  seqs[name] = { n: at.length, at, ayahs };
  urls[name] = decodeURI(new URL(p.url()).pathname);
};
const type = async (p, field, text, name) => { for (let i = 1; i <= text.length; i++) { await field.fill(text.slice(0, i)); await snap(p, `${name}-${i}`, {}, { calm: 450 }); } };
const dots = async (p, key, n) => { await p.locator(`[data-key='${key}']`).first().hover(); await btn(p, `خيارات الآية ${n}`, true).click(); await wait(p, 400); };
const item = (p, name) => p.getByRole("button", { name, exact: true }).last();
const dialog = (p) => p.locator("[role=dialog]").last();
const radio = (p, label, option) => p.getByRole("radiogroup", { name: label }).last().getByRole("radio", { name: option, exact: true }).first();
const sheetTo = async (p, loc, y = 260) => { await loc.evaluate((e, y) => { let m = e.parentElement; while (m && !(m.scrollHeight > m.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(m).overflowY))) m = m.parentElement; if (m) m.scrollTop += e.getBoundingClientRect().top - y; }, y); await wait(p, 250); };
const still = (p) => p.mouse.move(upright ? 540 : 720, upright ? 4 : 20);

const GROUPS = {
  async index() {
    const p = await visit();
    const row = (i) => p.locator("main ul > li").nth(i), field = p.locator("main input").first(), sort = p.locator("main button[aria-haspopup=menu]").first();
    // The home page opens on the verse of the day: this day's stands well by itself.
    await p.clock.setFixedTime(new Date(process.env.HOME_DAY ?? "2026-12-23T10:00:00"));
    await open(p, "/");
    if (process.env.HOME_DAY) console.log(process.env.HOME_DAY, (await p.locator("main .quran-text").first().innerText()).slice(0, 160));
    await snap(p, "home", { nav: p.locator("header a[href='/quran']").first() });
    if (process.env.HOME_DAY) return;
    await p.clock.setFixedTime(new Date());
    await open(p, "/quran");
    await snap(p, "index", { rows: around(await row(0).boundingBox(), await row(11).boundingBox()), row: row(0), num: row(0).locator(".list-num"), place: row(0).locator("[data-section]"), count: words(row(0), "٧ آيات"), field, filters: p.getByText("الكل", { exact: true }).first().locator("xpath=ancestor::*[@role='radiogroup' or @role='group'][1]"), mecca: p.getByText("مكية", { exact: true }).first(), medina: p.getByText("مدنية", { exact: true }).first(), sort, far: row(1), resume: "a[href='/continue']" });
    await type(p, field, "نور", "name");
    await snap(p, "name-3", { found: row(0), inText: p.getByText("في نص القرآن").first().locator("xpath=ancestor-or-self::*[self::a or self::button][1]") });
    await type(p, field, "18", "number");
    await field.fill("نور"); await wait(p, 600);
    await p.getByText("في نص القرآن").first().click(); await wait(p, 1800);
    await snap(p, "intext", { hits: p.locator("main ul").first() });
    await open(p, "/quran");
    await p.getByText("مكية", { exact: true }).first().click(); await snap(p, "mecca");
    await p.getByText("مدنية", { exact: true }).first().click(); await snap(p, "medina");
    await p.getByText("الكل", { exact: true }).first().click();
    const orders = ["ترتيب النزول", "الطول، الأطول أولًا"];
    await sort.click();
    await snap(p, "order-menu", { order0: p.getByRole("menuitemradio").first(), order1: p.getByRole("menuitemradio", { name: orders[0] }), order2: p.getByRole("menuitemradio", { name: orders[1] }), orderMenu: "[role=menu]" });
    await p.getByRole("menuitemradio", { name: orders[0] }).click(); await still(p); await snap(p, "order-revealed");
    await sort.click(); await snap(p, "order-menu2");
    await p.getByRole("menuitemradio", { name: orders[1] }).click(); await still(p); await snap(p, "order-long");
    await open(p, "/quran");
    await row(0).hover(); await snap(p, "row-hover", { menuBtn: btn(p, "خيارات السورة") });
    await btn(p, "خيارات السورة").click();
    await snap(p, "row-menu", { rowMenu: "[role=menu]", mHear: p.getByRole("menuitem").nth(0), mMemo: p.getByRole("menuitem").nth(1), mTafsir: p.getByRole("menuitem").nth(2) });
    await p.keyboard.press("Escape"); await p.locator("a[href='/continue']").click(); await wait(p, 2500); await still(p);
    await snap(p, "resumed");
  },
  async juz() {
    const p = await visit();
    await open(p, "/quran"); await snap(p, "index", { tabJuz: p.getByRole("tab", { name: /الأجزاء/ }), tabSaved: p.getByRole("tab", { name: /العلامات/ }) });
    await p.getByRole("tab", { name: /الأجزاء/ }).click(); await still(p);
    const j = (n) => p.locator(`main a[href='/juz/${n}']`).first();
    await snap(p, "juz", { juzRows: around(await j(1).boundingBox(), await j(12).boundingBox()), juz2: j(2) });
    await p.mouse.move(720, 400); await scroll(p, "juz-scroll", 520, 24);
    await snap(p, "juz-low", { juz29: j(29) });
    await j(29).click(); await p.locator("main h1").first().waitFor(); await wait(p, 1500); await still(p);
    await snap(p, "juz29", { juzSurahs: p.locator("main ul").first(), juzStart: p.getByRole("link", { name: /ابدأ القراءة/ }).first(), juzGoOn: p.getByRole("link", { name: /متابعة|تابع|أكمل|واصل/ }).last() });
    await p.getByText("الجزء التالي").first().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 132));
    await snap(p, "juz29-end", { juzNext: p.getByText("الجزء التالي").first().locator("xpath=ancestor::a[1]") });
    await p.getByText("الجزء التالي").first().click(); await wait(p, 1500); await p.evaluate(() => scrollTo(0, 0)); await still(p); await snap(p, "juz30");
    await open(p, "/quran?tab=saved"); await still(p);
    const card = p.locator("main a[href^='/surah/']").first(), sort = p.locator("main button[aria-haspopup=menu]").first();
    await snap(p, "saved", { savedList: p.locator("main ul").last(), savedSort: sort, savedMenuBtn: btn(p, "خيارات الآية") });
    await sort.click(); await snap(p, "saved-sort", { savedOrder: p.getByRole("menuitemradio").last() });
    await p.getByRole("menuitemradio").last().click(); await still(p); await snap(p, "saved-sorted");
    await btn(p, "خيارات الآية").click(); await snap(p, "saved-menu", { savedMenu: "[role=menu]", savedMove: p.getByText("نقل إلى").first(), savedTo: p.getByRole("menuitem", { name: /للحفظ/ }).or(p.getByRole("menuitemradio", { name: /للحفظ/ })).first(), savedRemove: p.getByRole("menuitem", { name: "إزالة" }) });
    await p.getByRole("menuitem", { name: "إزالة" }).click(); await still(p); await snap(p, "saved-gone");
    void card;
  },
  async reader() {
    const p = await visit();
    await open(p, "/surah/36"); await still(p);
    await snap(p, "yasin", { title: "main h1", modes: p.getByRole("radio", { name: "آية بآية" }).first().locator("xpath=.."), byAyah: p.getByRole("radio", { name: "آية بآية" }), flow: p.getByRole("radio", { name: "قراءة متصلة" }), where: btn(p, /انتقال سريع/) });
    await scroll(p, "read", 1000, 60);
    await open(p, "/surah/36");
    await p.getByRole("radio", { name: "قراءة متصلة" }).click(); await wait(p, 1500); await still(p); await snap(p, "flow");
    const page1 = p.locator("section[data-page]").first(); await scroll(p, "flow-scroll", await page1.evaluate((e) => e.getBoundingClientRect().top + scrollY - 128), 30); await snap(p, "flow-low", { page1 });
    await p.getByRole("radio", { name: "آية بآية" }).click(); await wait(p, 1000);
    await open(p, "/surah/36"); await btn(p, /انتقال سريع/).click(); await wait(p, 500);
    const go = p.getByRole("button", { name: "انتقال", exact: true }), ayah = p.getByRole("textbox", { name: "الآية" }), page = p.getByRole("textbox", { name: "الصفحة" });
    await p.evaluate(() => document.activeElement?.blur());
    await snap(p, "jump", { jump: dialog(p), jumpAyah: ayah, goAyah: go.nth(0), goJuz: go.nth(1), goPage: go.nth(2), jumpPage: page, jumpTop: around(await ayah.boundingBox(), await go.nth(0).boundingBox()), jumpJuz: around(await go.nth(1).boundingBox(), { ...(await go.nth(1).boundingBox()), y: (await page.boundingBox()).y - 34 }), jumpPageAll: around(await go.nth(2).boundingBox(), { ...(await page.boundingBox()), y: (await page.boundingBox()).y - 34 }) });
    await ayah.fill("58"); await snap(p, "jump-ayah");
    await go.nth(0).click(); await wait(p, 1500); await still(p); await snap(p, "jumped", { landed: "[data-key='36:58']" });
    await btn(p, /انتقال سريع/).click(); await wait(p, 500); await page.fill("300"); await snap(p, "jump-page");
    await go.nth(2).click(); await wait(p, 2600); await still(p); await snap(p, "jumped-page");
    await open(p, "/surah/112"); await p.getByText("معلومات عن سورة").first().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 190)); await still(p);
    const facts = p.getByText("معلومات عن سورة").first();
    await snap(p, "facts", { facts: around(await facts.boundingBox(), await p.getByText("الأجزاء", { exact: true }).last().boundingBox(), await p.getByText("الصفحات في مصحف المدينة").boundingBox()), next: p.getByText("السورة التالية").last().locator("xpath=ancestor::a[1]") });
    await p.getByText("السورة التالية").last().click(); await wait(p, 1800); await p.evaluate(() => scrollTo(0, 0)); await still(p); await snap(p, "falaq");
  },
  async ayah() {
    const p = await visit({}, { bookmarks: [] });
    const top = () => p.locator("[data-key='94:5']").first().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 132));
    const start = async () => { await open(p, "/surah/94"); await top(); await still(p); await wait(p, 300); };
    const row = p.locator("[data-key='94:5']").first();
    await start(); await snap(p, "ayah", { ayah: row });
    await row.hover(); await snap(p, "ayah-hover", { dots: btn(p, "خيارات الآية ٥", true) });
    await dots(p, "94:5", "٥");
    const names = { aPlay: "استمع من هنا", aMark: "وضع علامة", aFlag: "ضع علامة القراءة هنا", aCopy: "نسخ", aTest: "اختبر حفظك من هنا", aShare: "مشاركة", aImage: "صورة الآية", aNote: "ملاحظة" };
    await snap(p, "ayah-menu", { ...Object.fromEntries(Object.entries(names).map(([k, v]) => [k, item(p, v)])), aMenu: around(await item(p, names.aPlay).boundingBox(), await item(p, names.aNote).boundingBox()) });
    await item(p, names.aMark).click(); await still(p); await snap(p, "ayah-marked", { toast: p.getByText("وُضعت العلامة").first().locator("xpath=ancestor::*[2]") });
    await start(); await dots(p, "94:5", "٥"); await item(p, names.aFlag).click(); await still(p); await snap(p, "ayah-flag");
    await start(); await dots(p, "94:5", "٥"); await item(p, names.aShare).click(); await still(p); await snap(p, "ayah-shared");
    await start(); await dots(p, "94:5", "٥"); await item(p, names.aNote).click(); await wait(p, 400);
    await snap(p, "note-0", { note: dialog(p) });
    const said = "راجعتُ تفسيرَها اليوم.";
    for (const [i, n] of [6, 14, said.length].entries()) { await p.locator("textarea").fill(said.slice(0, n)); await snap(p, `note-${i + 1}`, i ? {} : { noteSave: item(p, "حفظ") }); }
    await item(p, "حفظ").click(); await still(p); await snap(p, "note-done");
    await start(); await dots(p, "94:5", "٥"); await item(p, names.aTest).click(); await wait(p, 1200); await p.keyboard.press("Escape"); await still(p); await snap(p, "ayah-test");
    // Leave memorization on in this browser no longer than its photograph.
    const q = await visit({ translations: [85], showTranslation: true }, { bookmarks: [] });
    await open(q, "/surah/94"); await wait(q, 2500);
    await q.locator("[data-key='94:5']").first().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 132)); await wait(q, 300);
    await dots(q, "94:5", "٥"); await item(q, "نسخ").click(); await wait(q, 400);
    await snap(q, "ayah-copy", { cText: item(q, "نسخ النص"), cRef: item(q, "نسخ مع المرجع"), cTrans: item(q, "نسخ مع الترجمة"), cAll: around(await item(q, "نسخ النص").boundingBox(), await item(q, "نسخ مع الترجمة").boundingBox()) });
    const r = await visit({}, { bookmarks: [] });
    await open(r, "/surah/94"); await r.locator("[data-key='94:5']").first().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 132)); await wait(r, 300);
    await dots(r, "94:5", "٥"); await item(r, "صورة الآية").click(); await wait(r, 1800);
    const pick = async (x) => { await r.getByRole("dialog").last().getByText(x, { exact: true }).first().click(); await wait(r, 900); };
    const D = dialog(r);
    await snap(r, "image", { image: D, iPaper: D.getByText("ورق", { exact: true }), iNight: D.getByText("ليل", { exact: true }), iWhite: D.getByText("أبيض", { exact: true }), i45: D.getByText("4:5", { exact: true }), i916: D.getByText("9:16", { exact: true }), iTrans: D.getByRole("switch"), iGet: btn(r, "تنزيل", true).and(D.getByRole("button")), iCopy: D.getByRole("button", { name: "نسخ الصورة" }) });
    await pick("ليل"); await snap(r, "image-night"); await pick("أبيض"); await snap(r, "image-white");
    await pick("4:5"); await snap(r, "image-45"); await pick("9:16"); await snap(r, "image-916");
    await pick("1:1"); await pick("ورق"); await D.getByRole("switch").click(); await wait(r, 3000);
    await snap(r, "image-trans", { image2: D, iGet: D.getByRole("button", { name: "تنزيل" }), iCopy: D.getByRole("button", { name: "نسخ الصورة" }) });
    await D.getByRole("button", { name: "نسخ الصورة" }).click(); await wait(r, 500); await snap(r, "image-copied");
  },
  async tafsir() {
    const p = await visit({}, { bookmarks: [] });
    const row = p.locator("[data-key='94:5']").first();
    await open(p, "/surah/94"); await row.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 300)); await row.hover();
    await snap(p, "taf-0", { tafBtn: row.getByRole("button", { name: "التفسير" }) });
    await row.getByRole("button", { name: "التفسير" }).click(); await wait(p, 2500); await still(p);
    const source = p.getByRole("combobox").or(p.locator("button[aria-haspopup=listbox]")).last(), D = dialog(p).or(p.locator("aside")).last();
    await snap(p, "taf-1", { panel: D, source });
    await source.click(); await wait(p, 500);
    const opt = (x) => p.getByRole("option", { name: x }).first();
    await snap(p, "taf-2", { sources: "[role=listbox]", sMuyassar: opt("الميسر"), sSaadi: opt("السعدي"), sKathir: opt("ابن كثير"), sTabari: opt("الطبري"), sQurtubi: opt("القرطبي"), });
    await p.getByRole("option").last().evaluate((e) => (e.closest("[role=listbox]").scrollTop = 999)); await wait(p, 300); await snap(p, "taf-2b", { sEnglish: p.getByRole("option").last() });
    await opt("السعدي").click(); await wait(p, 2500); await still(p); await snap(p, "taf-saadi", { tNext: btn(p, "الآية التالية"), tCopy: D.getByRole("button", { name: "نسخ" }).first(), tShare: D.getByRole("button", { name: "مشاركة" }).first() });
    await D.getByRole("button", { name: "الآية التالية" }).click(); await wait(p, 2200); await still(p); await snap(p, "taf-next");
    await D.getByRole("button", { name: "نسخ" }).first().click(); await still(p); await snap(p, "taf-copied");
    await open(p, "/surah/1"); await still(p); await snap(p, "word-0", { word: p.locator("[data-key='1:2'] [data-w]").nth(2), verse: "[data-key='1:2']" });
    await p.locator("[data-key='1:2'] [data-w]").nth(2).click(); await wait(p, 2500);
    const at = p.getByText("المعنى بالإنجليزية").first(), more = p.getByRole("button", { name: "تفسير الآية" }).or(p.getByRole("link", { name: "تفسير الآية" })).first();
    await snap(p, "word-1", { meaning: around(await at.boundingBox(), await p.getByText("the Lord", { exact: false }).first().boundingBox()), wordTafsir: more, wordCard: at.locator("xpath=ancestor::*[@role='dialog' or @data-radix-popper-content-wrapper][1]") });
    await more.click(); await wait(p, 2500); await still(p); await snap(p, "word-2", { panel2: D });
  },
  async display() {
    const p = await visit();
    await open(p, "/surah/67"); await still(p);
    const show = async () => { await btn(p, "العرض", true).click(); await wait(p, 700); }, hide = async () => { await p.keyboard.press("Escape"); await wait(p, 700); await still(p); };
    const D = dialog(p), sw = (x) => D.getByRole("switch", { name: x }).first();
    await snap(p, "disp-0", { dispBtn: btn(p, "العرض", true), text1: "[data-key='67:1']" });
    await show();
    await snap(p, "disp-1", { sheet: D, font: radio(p, "خط المصحف", "Amiri"), size: D.getByRole("slider").first(), fontRow: radio(p, "خط المصحف", "Amiri").locator("xpath=..") });
    await radio(p, "خط المصحف", "Amiri").click(); await snap(p, "disp-font");
    await radio(p, "خط المصحف", "Amiri Quran").click();
    await D.getByRole("slider").first().focus(); for (let i = 0; i < 4; i++) await p.keyboard.press("ArrowLeft");
    await snap(p, "disp-size", { size2: D.getByRole("slider").first(), sizeRow: around(await D.getByText(/حجم الخط ·/).boundingBox(), { x: 24, y: (await D.getByRole("slider").first().boundingBox()).y, width: 351, height: 16 }) }); await hide(); await snap(p, "disp-big");
    await p.evaluate(() => { const s = JSON.parse(localStorage["rahiquna-settings"]); s.state.quranSize = 32; localStorage["rahiquna-settings"] = JSON.stringify(s); });
    await open(p, "/surah/67"); await show(); await wait(p, 1500);
    if (!(await D.getByRole("checkbox").count())) { await sw("إظهار الترجمة").click(); await wait(p, 1500); }
    const box = (i) => D.getByRole("checkbox").nth(i);
    await sheetTo(p, box(0), 330); await snap(p, "tr-0", { tr1: box(0), tr2: box(1), trList: around(await box(0).boundingBox(), await box(3).boundingBox()) });
    await box(0).check(); await snap(p, "tr-1"); await box(1).check(); await snap(p, "tr-2"); await wait(p, 2500);
    await hide(); await p.evaluate(() => scrollTo(0, 250)); await snap(p, "tr-page");
    await p.evaluate(() => scrollTo(0, 0)); await show(); await wait(p, 600); await box(0).uncheck(); await box(1).uncheck(); await sw("إظهار الترجمة").click(); await sheetTo(p, sw("معاني الكلمات"), 200);
    await snap(p, "wbw-0", { wbw: sw("معاني الكلمات") }); await sw("معاني الكلمات").click(); await wait(p, 2500); await snap(p, "wbw-1", { wbwOn: sw("معاني الكلمات") });
    await hide(); await snap(p, "wbw-page", { wbwText: "[data-key='67:1']" });
    await show(); await sheetTo(p, sw("معاني الكلمات"), 200); await sw("معاني الكلمات").click(); await sheetTo(p, sw("ألوان التجويد"), 240); await snap(p, "taj-0", { taj: sw("ألوان التجويد") });
    await sw("ألوان التجويد").click(); await wait(p, 1500); await snap(p, "taj-1", { legend: D.locator("ul").last() });
    await hide(); await snap(p, "taj-page", { tajText: "[data-key='67:2']" });
    await show(); await sheetTo(p, sw("ألوان التجويد"), 200); await sw("ألوان التجويد").click();
    const west = D.getByText("عادية 0123"); await sheetTo(p, west, 300); await snap(p, "dig-0", { west, digits: west.locator("xpath=ancestor::*[@role='radiogroup'][1]") });
    await west.click(); await snap(p, "dig-1"); await hide(); await snap(p, "dig-page", { digText: "[data-key='67:1']" });
    await show(); await sheetTo(p, west, 300); await D.getByText("حسب اللغة").click();
    const speed = (x) => D.getByRole("radiogroup", { name: "التمرير التلقائي" }).getByText(x, { exact: true }); await sheetTo(p, speed("سريع"), 420);
    await snap(p, "auto-0", { slow: speed("بطيء"), mid: speed("متوسط"), fast: speed("سريع"), speeds: D.getByRole("radiogroup", { name: "التمرير التلقائي" }), reset: D.getByRole("button", { name: "استعادة الإعدادات الافتراضية" }) });
    for (const [i, x] of ["بطيء", "متوسط", "سريع"].entries()) { await speed(x).click(); await snap(p, `auto-${i + 1}`); }
    await snap(p, "auto-3", { slow3: speed("بطيء"), mid3: speed("متوسط"), fast3: speed("سريع") });
    await hide(); await p.evaluate(() => scrollTo(0, 250)); await snap(p, "auto-page", { autoGo: btn(p, "ابدأ التمرير") });
    await p.evaluate(() => scrollTo(0, 0)); await show(); await sheetTo(p, speed("سريع"), 420); await snap(p, "reset-0", { reset: D.getByRole("button", { name: "استعادة الإعدادات الافتراضية" }) });
    await D.getByRole("button", { name: "استعادة الإعدادات الافتراضية" }).click(); await snap(p, "reset-1");
  },
  /** The page that scrolls by itself, with a clock that only moves between two photographs. */
  async auto() {
    const p = await visit({ autoScrollSpeed: 60, showTranslation: false });
    await p.clock.install();
    await open(p, "/surah/67"); await p.evaluate(() => scrollTo(0, 250)); await wait(p, 500); await still(p);
    await btn(p, "ابدأ التمرير").click(); await still(p); await p.evaluate(() => document.activeElement?.blur());
    await p.clock.pauseAt(new Date(Date.now() + 60_000));
    await p.evaluate(() => scrollTo(0, 250));
    for (let i = 0; i < 100; i++) { await p.clock.runFor(33); await p.screenshot({ path: `${dir}auto-scroll-${i}.jpg`, type: "jpeg", quality: 86 }); if (i % 33 === 0) console.log("auto", i, await p.evaluate(() => scrollY)); }
    seqs["auto-scroll"] = { n: 100 }; urls["auto-scroll"] = "/surah/67";
  },
  async listen() {
    const p = await visit();
    await open(p, "/surah/67"); await p.evaluate(() => scrollTo(0, 700)); await still(p); await wait(p, 600);
    await snap(p, "lis-0", { play: btn(p, "استماع", true) });
    await btn(p, "استماع", true).click(); await wait(p, 500); await snap(p, "lis-ask", { fromHere: btn(p, "من الآية الظاهرة"), fromStart: btn(p, "من أول السورة"), ask: around(await btn(p, "من الآية الظاهرة").boundingBox(), await btn(p, "من أول السورة").boundingBox()) });
    await btn(p, "من أول السورة").click(); await still(p);
    await p.locator("[data-key='67:1'] .text-recite-text").first().waitFor({ timeout: 15000 });
    await watch(p, "rec", 24);
    boxes.lit1 = await p.locator("[data-key='67:1']").first().boundingBox();
    await snap(p, "lis-on", { bar: around(await btn(p, "فتح المشغل").boundingBox(), await btn(p, "إغلاق المشغل").boundingBox()) });
    await p.mouse.move(720, 500); await p.mouse.wheel(0, 1900); await wait(p, 900); await still(p); await snap(p, "lis-away", { back: btn(p, "العودة إلى الآية الحالية") });
    await btn(p, "العودة إلى الآية الحالية").click(); await wait(p, 1200); await still(p); await snap(p, "lis-back");
    await p.locator("header a[href='/adhkar']").first().click(); await wait(p, 1500); await still(p); await snap(p, "lis-stay", { bar2: around(await btn(p, "إيقاف مؤقت").boundingBox(), await btn(p, "إغلاق المشغل").boundingBox()) });
    await btn(p, "فتح المشغل").click(); await wait(p, 700);
    const D = dialog(p), b = (x) => D.getByRole("button", { name: x }).first();
    await snap(p, "play-0", { player: D, fwd: b("تقديم ١٠ ثوانٍ"), rew: b("رجوع ١٠ ثوانٍ"), skip: b("السورة التالية"), seek: D.getByRole("slider").first(), controls: around(await b("السورة السابقة").boundingBox(), await b("السورة التالية").boundingBox(), await D.getByRole("slider").first().boundingBox()) });
    await b("تقديم ١٠ ثوانٍ").click(); await snap(p, "play-fwd"); await b("رجوع ١٠ ثوانٍ").click(); await snap(p, "play-rew");
    await b("السورة التالية").click(); await wait(p, 2500); await snap(p, "play-next");
    await b("السورة السابقة").click(); await wait(p, 2500);
    const vol = D.getByRole("slider", { name: "مستوى الصوت" }); await vol.focus(); await snap(p, "vol-0", { vol0: vol, volume: vol.locator("xpath=ancestor::*[contains(@class,'max-w-')][1]") });
    await p.keyboard.press("Home"); for (let i = 0; i < 11; i++) await p.keyboard.press("PageUp").catch(() => {}); await p.keyboard.press("Home"); for (let i = 0; i < 12; i++) await p.keyboard.press(i % 2 ? "ArrowUp" : "ArrowUp"); await snap(p, "vol-1", { vol1: vol });
    const part = (label, x) => D.getByRole("radiogroup", { name: label }).first().getByText(x, { exact: true }).first();
    const group = (label) => D.getByRole("radiogroup", { name: label }).first();
    await sheetTo(p, group("السرعة"), 330); await snap(p, "speed-0", { speed: group("السرعة"), speed125: group("السرعة").getByRole("radio").nth(2) });
    await group("السرعة").getByRole("radio").nth(2).click(); await snap(p, "speed-1"); await group("السرعة").getByRole("radio").nth(1).click();
    const rep = D.getByText("تكرار كل آية", { exact: true }).first(); await sheetTo(p, rep, 260); await snap(p, "rep-0", { repAyah: rep, repRange: D.getByText("تكرار مقطع", { exact: true }).first() });
    await rep.click(); await snap(p, "rep-1"); await D.getByText("تكرار مقطع", { exact: true }).first().click(); await wait(p, 400);
    const gap = D.getByRole("radiogroup", { name: "مهلة بين التكرارات" }).or(D.getByRole("group", { name: "مهلة بين التكرارات" })).first(), times = D.getByText("عدد المرات").first();
    await snap(p, "rep-2", { times: around(await times.boundingBox(), await D.locator("input").nth(2).boundingBox()), gap, gap5: gap.getByRole("radio").nth(2), repArea: D.getByText("من", { exact: true }).last().locator("xpath=../.."), repRow: rep.locator("xpath=ancestor::*[@role='radiogroup' or @role='group'][1]"), fromTo: around(await D.getByText("من", { exact: true }).last().boundingBox(), await D.getByText("إلى", { exact: true }).last().boundingBox(), await D.locator("input").nth(1).boundingBox()) });
    await gap.getByRole("radio").nth(2).click(); await snap(p, "rep-3");
    await D.getByText("إيقاف", { exact: true }).first().click(); await wait(p, 300);
    const sleep = group("مؤقت الإيقاف"); await sheetTo(p, sleep, 330); await snap(p, "sleep-0", { sleep, sleep30: sleep.getByRole("radio").nth(2), sleepEnd: sleep.getByRole("radio").last() });
    await sleep.getByRole("radio").nth(2).click(); await snap(p, "sleep-1", { sleepEnd1: sleep.getByRole("radio").last(), goOn1: D.getByRole("switch", { name: "المتابعة إلى السورة التالية" }) }); await sleep.getByRole("radio").last().click(); await snap(p, "sleep-2", { goOn: D.getByRole("switch", { name: "المتابعة إلى السورة التالية" }) }); await sleep.getByRole("radio").first().click();
    await sheetTo(p, b("تغيير القارئ"), 560); await snap(p, "recs-btn", { change: b("تغيير القارئ") });
    await b("تغيير القارئ").click(); await wait(p, 900); const R = dialog(p), find = R.locator("input").last();
    await p.evaluate(() => document.activeElement?.blur()); await snap(p, "recs-0", { recs: R, recFind: find, follows: R.getByRole("button", { name: "يتابع الآية", exact: true }) });
    for (const [i, x] of ["المن", "المنشاوي"].entries()) { await find.fill(x); await snap(p, `recs-name-${i}`); }
    await find.fill(""); await R.getByRole("button", { name: "يتابع الآية", exact: true }).click(); await snap(p, "recs-follow", { star: R.getByRole("button", { name: "أضف إلى المفضلة" }).nth(1) });
    await R.getByRole("button", { name: "أضف إلى المفضلة" }).nth(1).click(); await wait(p, 300); await R.evaluate((e) => e.querySelectorAll("*").forEach((x) => x.scrollTop && (x.scrollTop = 0))); await snap(p, "recs-fav", { favs: R.getByText("المفضلون").first() });
  },
  async offline() {
    const p = await visit();
    await open(p, "/surah/112"); await still(p); await snap(p, "dl-0", { dl: btn(p, "تنزيل", true) });
    await btn(p, "تنزيل", true).click(); await p.getByText("منزّلة").first().waitFor({ timeout: 20000 }); await still(p); await snap(p, "dl-1", { dlDone: p.getByText("منزّلة").first().locator("xpath=ancestor-or-self::*[self::button or self::span][last()]") });
    await wait(p, 5000); await p.context().setOffline(true); await wait(p, 800); await btn(p, "استماع", true).click(); await wait(p, 3000); await still(p);
    await snap(p, "dl-off", { offNote: p.getByText(/دون إنترنت|غير متصل|بلا اتصال/).first() });
  },
  async memo() {
    const p = await visit({}, { review: {} });
    await open(p, "/surah/67"); await still(p); await snap(p, "memo-0", { memoBtn: btn(p, "وضع الحفظ والمراجعة", true) });
    await btn(p, "وضع الحفظ والمراجعة", true).click(); await wait(p, 800);
    const D = dialog(p), on = D.getByRole("switch").first(), a1 = p.locator("[data-key='67:1']").first();
    if ((await on.getAttribute("aria-checked")) !== "true") { await snap(p, "memo-sheet0", { memoOn0: on }); await on.click(); }
    await snap(p, "memo-sheet", { memoSheet: D, memoOn: on });
    const styles = [["الكل", "all"], ["أول كلمة", "first"], ["أوائل الحروف", "letters"], ["تمويه", "blur"]];
    for (const [i, [label, name]] of styles.entries()) {
      if (i) { await btn(p, "وضع الحفظ والمراجعة", true).click(); await wait(p, 600); }
      await D.getByText(label, { exact: true }).first().click(); await snap(p, `sheet-${name}`, { [`style${i}`]: D.getByText(label, { exact: true }).first() });
      await p.keyboard.press("Escape"); await wait(p, 600); await still(p); await snap(p, `memo-${name}`, i ? {} : { m1: a1, m12: around(await a1.boundingBox(), await p.locator("[data-key='67:2']").first().boundingBox()) });
    }
    await btn(p, "وضع الحفظ والمراجعة", true).click(); await wait(p, 600); await D.getByText("أول كلمة", { exact: true }).first().click(); await p.keyboard.press("Escape"); await wait(p, 600);
    const w = a1.locator("[data-w]").nth(3); boxes.tapWord = await w.boundingBox(); await w.click(); await still(p); await snap(p, "memo-tap", { showAyah: btn(p, "إظهار الآية") });
    await btn(p, "إظهار الآية").click(); await still(p);
    const grade = (x) => p.getByRole("group", { name: "كيف كان حفظك؟" }).first().getByRole("button", { name: x });
    await snap(p, "memo-show", { shown: a1, g1: grade("لم أحفظها"), g2: grade("صعبة"), g3: grade("أتقنتها"), grades: p.getByRole("group", { name: "كيف كان حفظك؟" }).first() });
    await grade("أتقنتها").click(); await still(p); await wait(p, 900); await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await snap(p, "memo-graded", { due: p.getByText("المراجعة القادمة").first() });
    await btn(p, "وضع الحفظ والمراجعة", true).click(); await wait(p, 600); await snap(p, "memo-again0", { again: btn(p, "أخفِ من جديد") }); await btn(p, "أخفِ من جديد").click(); await wait(p, 600); await p.keyboard.press("Escape"); await wait(p, 500); await still(p); await snap(p, "memo-again");
    const q = await visit({ hideText: true, memoHideWhileReciting: true, autoFollow: false });
    await open(q, "/surah/112"); await still(q); await snap(q, "tas-0"); await btn(q, "وضع الحفظ والمراجعة", true).click(); await wait(q, 700);
    await snap(q, "tas-sheet", { tasSwitch: q.getByRole("switch", { name: "إخفاء الآية أثناء تلاوتها" }), tasGo: btn(q, "ابدأ التسميع") });
    await btn(q, "ابدأ التسميع").click(); await still(q); await wait(q, 1200); boxes.tas1 = await q.locator("[data-key='112:1']").first().boundingBox(); await watch(q, "tas", 8);
    const entry = (d) => ({ state: "review", at: now - 3 * DAY, due: now - d * DAY, interval: 2, last: "hard" });
    const r = await visit({}, { review: { "67:1": entry(0.1), "67:2": entry(0.2), "112:1": entry(0.3), "94:5": entry(0.4) } });
    await open(r, "/library?tab=review"); await r.evaluate(() => scrollTo(0, 330)); await still(r); await snap(r, "review", { reviewList: r.locator("main ul").last(), reviewGo: r.getByRole("link", { name: /مراجعة/ }).first() });
  },
  async search() {
    const p = await visit();
    await open(p, "/quran"); const box = p.locator("header").getByText("ابحث").first().locator("xpath=ancestor-or-self::button[1]"); await snap(p, "index", { searchBox: box });
    await box.click(); await wait(p, 900); const D = dialog(p), field = D.locator("input").first();
    await snap(p, "pal-0", { palette: D, palField: field });
    for (const [i, x] of ["البق", "البقرة", "البقرة 255"].entries()) { await field.fill(x); await wait(p, 500); await snap(p, `pal-ayah-${i}`, i === 2 ? { palGo: D.getByText("انتقل إلى البقرة").first().locator("xpath=ancestor-or-self::*[@role='option' or self::button or self::a][1]") } : {}); }
    await field.fill("جزء 30"); await wait(p, 600); await snap(p, "pal-juz", { palJuzRow: D.getByText("الجزء ٣٠").first().locator("xpath=ancestor-or-self::*[@role='option' or self::button or self::a][1]") });
    for (const [i, x] of ["الر", "الرحمة"].entries()) { await field.fill(x); await wait(p, 1500); await snap(p, `pal-word-${i}`); }
    const all = D.getByText("عرض كل النتائج").first(); await sheetTo(p, all, 620); await snap(p, "pal-all", { palAll: all });
    await field.press("Escape"); await open(p, "/quran"); await box.click(); await wait(p, 700); await field.fill("البقرة 255"); await wait(p, 600); await field.press("Enter"); await wait(p, 2500); await still(p); await snap(p, "pal-went");
    await open(p, "/search"); await p.locator("main input").first().fill("الرحمة"); await p.keyboard.press("Enter"); await wait(p, 2500); await still(p);
    await snap(p, "found", { foundList: p.locator("main ul").first(), foundField: p.locator("main input").first() });
    const had = p.getByText(/^الأحاديث/).last(); await had.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 150)); await snap(p, "found-hadith", { hadithHead: had, hadithList: p.locator("main ul").last() });
    await p.evaluate(() => (localStorage["rahiquna-search-recent"] = JSON.stringify(["الرحمة", "الكهف", "البقرة 255", "الصبر"])));
    await open(p, "/search"); await still(p); await snap(p, "recent", { recent: p.getByText("عمليات البحث الأخيرة").first().locator("xpath=../..") });
  },
  async keys() {
    const p = await visit();
    await open(p, "/surah/67"); await still(p); await snap(p, "keys-0");
    await p.keyboard.press("Space"); await p.locator("[data-key='67:1'] .text-recite-text").first().waitFor({ timeout: 15000 }); await wait(p, 700); await snap(p, "keys-play"); await p.keyboard.press("Space"); await snap(p, "keys-pause");
    await p.keyboard.press("ArrowLeft"); await wait(p, 900); await snap(p, "keys-next"); await p.keyboard.press("ArrowLeft"); await wait(p, 900); await snap(p, "keys-next2"); await p.keyboard.press("ArrowRight"); await wait(p, 900); await snap(p, "keys-prev");
    await p.keyboard.press("?"); await wait(p, 700); await snap(p, "keys-all", { shortcuts: dialog(p) });
  },
};
/** The reel's own, each verse large and whole. */
const BIG = { quranSize: 38 };
const top = (p, key, y = 150) => p.locator(`[data-key='${key}']`).first().evaluate((e, y) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - y, behavior: "instant" }), y);
Object.assign(GROUPS, {
  async "reel-read"() {
    const p = await visit(BIG);
    await open(p, "/quran"); await still(p);
    const row = (i) => p.locator("main ul > li").nth(i);
    await snap(p, "index", { rowFat: row(0), resume: "a[href='/continue']", rows: around(await row(0).boundingBox(), await row(8).boundingBox()) });
    await open(p, "/surah/1"); await still(p);
    const mode = (x) => p.getByRole("radio", { name: x });
    await snap(p, "fat", { modes: mode("آية بآية").first().locator("xpath=.."), byAyah: mode("آية بآية"), flow: mode("قراءة متصلة"), dispBtn: btn(p, "العرض", true), text1: "[data-key='1:2']" });
    await mode("قراءة متصلة").click(); await wait(p, 1500); await still(p); await snap(p, "flow");
    await p.locator("section[data-page]").first().evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 120, behavior: "instant" })); await snap(p, "flow-page", { page1: p.locator("section[data-page]").first() });
    await mode("آية بآية").click(); await wait(p, 800); await open(p, "/surah/1"); await still(p);
    const show = async () => { await btn(p, "العرض", true).click(); await wait(p, 700); }, hide = async () => { await p.keyboard.press("Escape"); await wait(p, 700); await still(p); };
    const D = dialog(p), sw = (x) => D.getByRole("switch", { name: x }).first(), size = D.getByRole("slider").first();
    await show(); await snap(p, "sheet", { sheet: D, size0: size }); await size.focus(); for (let i = 0; i < 4; i++) await p.keyboard.press("ArrowLeft"); await snap(p, "sheet-big", { size1: size }); await hide(); await snap(p, "fat-big");
    await p.evaluate(() => { const s = JSON.parse(localStorage["rahiquna-settings"]); s.state.quranSize = 38; localStorage["rahiquna-settings"] = JSON.stringify(s); });
    await open(p, "/surah/1"); await show(); await sheetTo(p, sw("ألوان التجويد"), 420); await snap(p, "taj-0", { taj: sw("ألوان التجويد") }); await sw("ألوان التجويد").click(); await wait(p, 1500); await snap(p, "taj-1"); await hide(); await snap(p, "taj-page");
    const q = await visit({ ...BIG, translations: [85], showTranslation: true });
    await open(q, "/surah/1"); await wait(q, 2500); await still(q); await snap(q, "tr-page");
    const c = await visit(BIG);
    await open(c, "/quran"); await c.locator("a[href='/continue']").click(); await wait(c, 3000); await still(c); await snap(c, "resumed", { landed: "[data-key='67:12']" });
  },
  async "reel-ayah"() {
    const p = await visit(BIG, { bookmarks: [] }), row = p.locator("[data-key='94:5']").first();
    const start = async (q = p) => { await open(q, "/surah/94"); await top(q, "94:5", 200); await still(q); await wait(q, 300); };
    await start(); await snap(p, "ayah", { ayah: row }); await row.hover(); await snap(p, "ayah-hover", { dots: btn(p, "خيارات الآية ٥", true) });
    await dots(p, "94:5", "٥");
    const names = { aPlay: "استمع من هنا", aMark: "وضع علامة", aTafsir: "التفسير", aImage: "صورة الآية", aNote: "ملاحظة" };
    await snap(p, "ayah-menu", { ...Object.fromEntries(Object.entries(names).map(([k, v]) => [k, item(p, v)])), aMenu: around(await item(p, names.aPlay).boundingBox(), await item(p, names.aNote).boundingBox()) });
    await item(p, names.aMark).click(); await still(p); await snap(p, "ayah-marked");
    await start(); await dots(p, "94:5", "٥"); await item(p, "التفسير").click(); await wait(p, 2500); await still(p);
    const source = p.getByRole("combobox").or(p.locator("button[aria-haspopup=listbox]")).last(), D = dialog(p).or(p.locator("aside")).last();
    await snap(p, "taf-1", { panel: D, source }); await source.click(); await wait(p, 500); await snap(p, "taf-2", { sources: "[role=listbox]" });
    const r = await visit(BIG, { bookmarks: [] }); await start(r); await dots(r, "94:5", "٥"); await item(r, "صورة الآية").click(); await wait(r, 1800);
    const I = dialog(r); await snap(r, "image", { image: I, iNight: I.getByText("ليل", { exact: true }) }); await I.getByText("ليل", { exact: true }).click(); await wait(r, 900); await snap(r, "image-night");
    await open(p, "/surah/1"); await still(p); await snap(p, "word-0", { word: p.locator("[data-key='1:2'] [data-w]").nth(2), verse: "[data-key='1:2']" });
    await p.locator("[data-key='1:2'] [data-w]").nth(2).click(); await wait(p, 2500);
    const at = p.getByText("المعنى بالإنجليزية").first();
    await snap(p, "word-1", { meaning: around(await at.boundingBox(), await p.getByText("the Lord", { exact: false }).first().boundingBox()), wordCard: at.locator("xpath=ancestor::*[@role='dialog' or @data-radix-popper-content-wrapper][1]") });
  },
  async "reel-listen"() {
    const p = await visit(BIG);
    await open(p, "/surah/1"); await still(p); await snap(p, "lis-0", { play: btn(p, "استماع", true) });
    await btn(p, "استماع", true).click(); await still(p); await p.locator("[data-key='1:1'] .text-recite-text").first().waitFor({ timeout: 15000 });
    await watch(p, "rec", 16); await snap(p, "lis-on", { bar: around(await btn(p, "فتح المشغل").boundingBox(), await btn(p, "إغلاق المشغل").boundingBox()) });
    await btn(p, "فتح المشغل").click(); await wait(p, 700);
    const D = dialog(p), b = (x) => D.getByRole("button", { name: x }).first(), group = (label) => D.getByRole("radiogroup", { name: label }).first();
    await snap(p, "play-0", { player: D, change: b("تغيير القارئ") });
    await b("تغيير القارئ").click(); await wait(p, 900); await p.evaluate(() => document.activeElement?.blur());
    const R = dialog(p), pick = R.getByText("محمد صديق المنشاوي").first(); await snap(p, "recs-0", { recs: R, pick }); await pick.click(); await wait(p, 2500); await still(p);
    await D.evaluate((e) => [e, ...e.querySelectorAll("*")].forEach((x) => x.scrollTop && (x.scrollTop = 0))); await snap(p, "recs-2");
    const rep = D.getByText("تكرار كل آية", { exact: true }).first(), sleep = group("مؤقت الإيقاف"); await sheetTo(p, rep, 480); await snap(p, "rep-0", { repAyah: rep, repRow: rep.locator("xpath=ancestor::*[@role='radiogroup' or @role='group'][1]") }); await rep.click(); await snap(p, "rep-1", { sleep, sleep30: sleep.getByRole("radio").nth(2) });
    await sleep.getByRole("radio").nth(2).click(); await snap(p, "sleep-1");
    const q = await visit(BIG); await open(q, "/surah/1"); await still(q); await snap(q, "dl-0", { dl: btn(q, "تنزيل", true) }); await btn(q, "تنزيل", true).click(); await q.getByText("منزّلة").first().waitFor({ timeout: 20000 }); await still(q); await snap(q, "dl-1");
    await wait(q, 5000); await q.context().setOffline(true); await wait(q, 800); await btn(q, "استماع", true).click(); await wait(q, 3500); await still(q); await snap(q, "dl-off", { offNote: q.getByText(/دون إنترنت|غير متصل|بلا اتصال/).first() });
  },
  async "reel-memo"() {
    const p = await visit(BIG, { review: {} });
    await open(p, "/surah/94"); await still(p); await snap(p, "memo-0", { memoBtn: btn(p, "وضع الحفظ والمراجعة", true) });
    await btn(p, "وضع الحفظ والمراجعة", true).click(); await wait(p, 800);
    const D = dialog(p), on = D.getByRole("switch").first(), a1 = p.locator("[data-key='94:1']").first();
    if ((await on.getAttribute("aria-checked")) !== "true") await on.click(); await D.getByText("أول كلمة", { exact: true }).first().click();
    await snap(p, "memo-sheet", { memoSheet: D }); await p.keyboard.press("Escape"); await wait(p, 600); await still(p); await snap(p, "memo-first", { m1: a1, showAyah: btn(p, "إظهار الآية") });
    boxes.tapWord = await a1.locator("[data-w]").nth(1).boundingBox(); await a1.locator("[data-w]").nth(1).click(); await still(p); await snap(p, "memo-tap");
    await btn(p, "إظهار الآية").click(); await still(p); const G = p.getByRole("group", { name: "كيف كان حفظك؟" }).first();
    await snap(p, "memo-show", { grades: G, g3: G.getByRole("button", { name: "أتقنتها" }) }); await G.getByRole("button", { name: "أتقنتها" }).click(); await still(p); await wait(p, 900); await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await snap(p, "memo-graded", { due: p.getByText("المراجعة القادمة").first() });
    const q = await visit({ ...BIG, hideText: true, memoHideWhileReciting: true, autoFollow: false });
    await open(q, "/surah/112"); await still(q); await btn(q, "وضع الحفظ والمراجعة", true).click(); await wait(q, 700); await snap(q, "tas-sheet", { tasGo: btn(q, "ابدأ التسميع") });
    await btn(q, "ابدأ التسميع").click(); await still(q); await wait(q, 1200); boxes.tas1 = await q.locator("[data-key='112:1']").first().boundingBox(); await watch(q, "tas", 8);
  },
  async "reel-search"() {
    const p = await visit(BIG);
    await open(p, "/quran"); const box = p.locator("header").getByText("ابحث").first().locator("xpath=ancestor-or-self::button[1]"); await still(p); await snap(p, "index2", { searchBox: box });
    await box.click(); await wait(p, 900); const D = dialog(p), field = D.locator("input").first(); await snap(p, "pal-0", { palette: D });
    for (const [i, x] of ["الر", "الرح", "الرحمة"].entries()) { await field.fill(x); await wait(p, 1500); await snap(p, `pal-word-${i}`); }
    await open(p, "/search"); await p.locator("main input").first().fill("الرحمة"); await p.keyboard.press("Enter"); await wait(p, 2500); await still(p); await snap(p, "found", { foundList: p.locator("main ul").first() });
  },
});
Object.assign(GROUPS, (await import("./capture-listen.mjs")).default({ visit, open, snap, still, wait, btn, dialog, scroll, watch, sheetTo, around, BIG }), (await import("./capture-new.mjs")).default({ visit, open, snap, still, wait, btn, dialog, scroll, around, dir, record: (name, x) => { seqs[name] = x; urls[name] ??= x.url; }, BIG }));
const jobs = Object.entries(GROUPS).filter(([k]) => (only.length ? only.includes(k) : !/^(reel|listen-|new-)/.test(k)));
for (const [name, run] of jobs) {
  [boxes, urls, seqs] = [{}, {}, {}];
  const t0 = Date.now();
  try { await run(); console.log("done", name, Math.round((Date.now() - t0) / 1000), "s"); } catch (e) { console.log("STOPPED", name, "—", e.stack.split("\n").filter((l) => /Error|waiting|capture-quran/.test(l)).slice(0, 4).join(" | ").slice(0, 420)); process.exitCode = 1; }
  writeFileSync(`${dir}${name}.json`, JSON.stringify({ boxes, urls, seqs }));
  await Promise.all(browser.contexts().map((c) => c.close()));
}
await browser.close();
