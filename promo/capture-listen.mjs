/** The listening section, photographed for its reel: node promo/capture-quran.mjs <address> listen-find listen-reciter listen-saved listen-follow (which has the helpers). */
export default ({ visit, open, snap, still, wait, btn, dialog, scroll, watch, sheetTo, around, BIG }) => {
  const list = async (p, query = "") => { await p.goto((await p.evaluate(() => location.origin)) + "/listen" + query); await p.locator("main .list-row").first().waitFor({ timeout: 15000 }); await p.evaluate(() => document.fonts.ready); await wait(p, 900); await still(p); };
  const style = (p, x) => p.getByRole("radio", { name: x, exact: true }).first();
  const menu = (p, x) => p.locator("main button[aria-haspopup=menu]").filter({ hasText: x }).first();
  /** Al-Husary's page: six recordings. */
  const husary = async (p) => { await open(p, "/listen/118"); await p.locator("main .list-row").first().waitFor({ timeout: 15000 }); await still(p); await wait(p, 500); };
  const row = (p, name) => p.locator("main li.list-row").filter({ has: p.getByText(name, { exact: true }) }).first();
  const bar = async (p) => around(await btn(p, "فتح المشغل").boundingBox(), await btn(p, "إغلاق المشغل").boundingBox());
  const said = (p) => { p.on("dialog", (d) => { console.log("   asked:", d.message()); void d.accept(); }); };
  return {
    async "listen-find"() {
      const p = await visit(BIG);
      await list(p); const field = p.locator("main input").first();
      await snap(p, "list", { field, count: p.getByText("٢٤٦ قارئًا").first(), styles: style(p, "مرتل").locator("xpath=.."), murattal: style(p, "مرتل"), mujawwad: style(p, "مجود"), muallim: style(p, "معلم"), riw: menu(p, "الرواية"), full: p.getByRole("button", { name: "المصحف كاملًا فقط" }), follow: p.getByRole("button", { name: "يتابع الآية" }) });
      await scroll(p, "run", 1500, 50); await list(p);
      for (const [i, x] of ["ال", "الحص", "الحصري"].entries()) { await field.fill(x); await snap(p, `find-${i}`, i === 2 ? { husary: p.locator("main .list-row").first() } : {}, { calm: 500 }); }
      await list(p); await menu(p, "الرواية").click(); await wait(p, 400); const opt = (x) => p.getByRole("menuitemradio").filter({ hasText: x }).first();
      await snap(p, "riw-menu", { riwMenu: "[role=menu]", hafs: opt("حفص عن عاصم"), warsh: opt("ورش عن نافع"), qalun: opt("قالون عن نافع") });
      await opt("ورش عن نافع").click(); await still(p); await snap(p, "riw-warsh");
      await list(p); for (const [x, n] of [["مرتل", "st-murattal"], ["مجود", "st-mujawwad"], ["معلم", "st-muallim"]]) { await style(p, x).click(); await still(p); await snap(p, n); }
      await style(p, "الكل").click(); await p.getByRole("button", { name: "المصحف كاملًا فقط" }).click(); await still(p); await snap(p, "full-on");
    },
    async "listen-reciter"() {
      const p = await visit(BIG); await husary(p); const field = p.locator("main input").first(), choose = p.locator("main button[role=combobox], main button[aria-haspopup=listbox]").first();
      await snap(p, "rec", { moshaf: choose, playAll: btn(p, "تشغيل الكل"), dlAll: btn(p, "تنزيل الكل"), favBtn: btn(p, "أضف إلى المفضلة"), recFind: field, head: "main header" });
      await choose.click(); await wait(p, 400); await snap(p, "rec-menu", { recMenu: "[role=listbox]", recMujawwad: p.getByRole("option", { name: /المجود/ }) });
      await p.getByRole("option", { name: /المجود/ }).click(); await wait(p, 700); await still(p); await snap(p, "rec-mujawwad");
      await btn(p, "تشغيل الكل").click(); await btn(p, "إيقاف مؤقت").waitFor({ timeout: 15000 }); await still(p); await wait(p, 1500); await snap(p, "rec-all");
      for (const [i, x] of ["ال", "الملك"].entries()) { await field.fill(x); await snap(p, `sura-${i}`, i ? { mulk: row(p, "الملك"), mulkPlay: row(p, "الملك").getByRole("button").last() } : {}, { calm: 500 }); }
      await row(p, "الملك").getByRole("button").last().click(); await wait(p, 3500); await still(p); await snap(p, "sura-play", { bar: bar(p) });
      await field.fill(""); await wait(p, 500); const add = (x) => row(p, x).getByRole("button", { name: "أضف إلى قائمة التشغيل" });
      await p.evaluate(() => document.activeElement?.blur()); await snap(p, "queue-0", { add1: add("يوسف"), add2: add("الكهف"), add3: add("مريم") });
      await add("يوسف").click(); await still(p); await snap(p, "queue-1"); await add("الكهف").click(); await still(p); await snap(p, "queue-2"); await add("مريم").click(); await still(p); await snap(p, "queue-3"); await wait(p, 5000);
      await btn(p, "فتح المشغل").click(); await wait(p, 800); const D = dialog(p), b = (x) => D.getByRole("button", { name: x }).first(), group = (x) => D.getByRole("radiogroup", { name: x }).first();
      await snap(p, "pl-0", { player: D, fwd: b("تقديم ١٠ ثوانٍ"), rew: b("رجوع ١٠ ثوانٍ") }); await b("تقديم ١٠ ثوانٍ").click(); await wait(p, 600); await snap(p, "pl-fwd"); await b("رجوع ١٠ ثوانٍ").click(); await wait(p, 600);
      const vol = D.getByRole("slider", { name: "مستوى الصوت" }), speed = group("السرعة"), sleep = group("مؤقت الإيقاف");
      await snap(p, "pl-rew", { speed, speed125: speed.getByRole("radio").nth(2), volume: vol.locator("xpath=ancestor::*[contains(@class,'max-w-')][1]") });
      await speed.getByRole("radio").nth(2).click(); await snap(p, "pl-speed"); await speed.getByRole("radio").nth(1).click();
      await vol.focus(); await p.keyboard.press("Home"); for (let i = 0; i < 12; i++) await p.keyboard.press("ArrowUp"); await snap(p, "pl-vol", { vol1: vol });
      const down = b("نقل للأسفل"); await sheetTo(p, down, 700); await snap(p, "pl-queue", { queue: D.locator("ol").last(), down }); await down.click(); await wait(p, 300); await snap(p, "pl-moved");
      await sheetTo(p, sleep, 620); await snap(p, "pl-sleep0", { sleep, sleep30: sleep.getByRole("radio").nth(2) }); await sleep.getByRole("radio").nth(2).click(); await snap(p, "pl-sleep1");
      await p.keyboard.press("Escape"); await wait(p, 500); await p.locator("header a[href='/adhkar']").first().click(); await wait(p, 1500); await still(p); await snap(p, "stay", { bar2: bar(p) });
    },
    async "listen-saved"() {
      const p = await visit(BIG); said(p); await husary(p); await btn(p, "أضف إلى المفضلة").click(); await still(p); await snap(p, "fav-on");
      await open(p, "/listen/112"); await btn(p, "أضف إلى المفضلة").click(); await wait(p, 300); await list(p); await snap(p, "fav-top", { favs: p.locator("section[aria-labelledby='fav-h']") });
      await husary(p); await p.locator("main input").first().fill("الملك"); await wait(p, 500); const r = row(p, "الملك"), dl = r.getByRole("button", { name: "تنزيل للاستماع دون اتصال" });
      await snap(p, "dl-0", { dl, dlRow: r }); await dl.click(); await p.getByText("متاح دون إنترنت").first().waitFor({ timeout: 40000 }).catch(() => console.log("   not saved")); await still(p); await snap(p, "dl-1", { dlDone: r });
      await wait(p, 5000); await p.context().setOffline(true); await wait(p, 800); await r.getByRole("button").first().click(); await wait(p, 3500); await still(p); await snap(p, "dl-off", { offNote: p.getByText(/دون إنترنت|غير متصل|بلا اتصال/).first() });
    },
    async "listen-follow"() {
      const p = await visit(BIG); await list(p, "?follow=1"); const r = p.locator("main li.list-row").filter({ hasText: "المنشاوي" }).first(), use = r.getByRole("button");
      await snap(p, "fol", { use, folRow: r }); await use.click(); await still(p); await snap(p, "fol-used", { goRead: btn(p, "تابع القراءة") });
      await open(p, "/surah/1"); await still(p); await snap(p, "fat", { play: btn(p, "استماع", true) });
      await btn(p, "استماع", true).click(); await still(p); await p.locator("[data-key='1:1'] .text-recite-text").first().waitFor({ timeout: 15000 }); await watch(p, "with", 4);
    },
    /** The page following the recitation: moved by hand, as the site moves it, so that no photograph is torn. */
    async "listen-move"() {
      const p = await visit({ ...BIG, autoFollow: false }); await p.evaluate(() => { const s = JSON.parse(localStorage["rahiquna-player"]); s.state.reciterId = "qdc-9"; localStorage["rahiquna-player"] = JSON.stringify(s); });
      await open(p, "/surah/1"); await still(p); await btn(p, "استماع", true).click(); await still(p); const lit = (k) => p.locator(`[data-key='1:${k}'] .text-recite-text`).first().waitFor({ timeout: 25000 });
      await lit(3); await watch(p, "third", 3.6); await lit(4); await scroll(p, "move", 464, 24); await snap(p, "moved", {}, { calm: 0 });
    },
  };
};
