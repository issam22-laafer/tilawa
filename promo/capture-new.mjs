/**
 * Reciting aloud and the habit tracker, photographed for their reel: node promo/capture-quran.mjs <address of the dev server> new-recite new-memo new-habits new-track.
 * Nobody recites here: the site's own state is moved from word to word, as its engine moves it, so that no photograph is late. It takes the dev server, which gives out the site's modules.
 */
export default ({ visit, open, snap, still, wait, btn, dialog, scroll, around, dir, record, BIG }) => {
  const site = (p, f, arg) => p.evaluate(async ([f, arg]) => {
    const at = (x) => import(/* @vite-ignore */ `/src/${x}`);
    const { useRecite, level } = await at("features/recite/store.ts"), { useMemoReveal } = await at("features/quran/reader/memo.tsx"), { useSettings } = await at("features/settings/store.ts");
    return new Function("recite", "level", "memo", "settings", "x", f)(useRecite, level, useMemoReveal, useSettings, arg);
  }, [f, arg]);
  const set = (p, x) => site(p, "recite.setState(x)", x);
  const bar = "[data-recite-bar] > div";
  const word = (p, a, w) => p.locator(`[data-key='${a}'] [data-w="${w}"]`).first();
  const loud = [0.35, 0.8, 0.55, 0.95, 0.4, 0.7, 0.9, 0.5];
  /** One photograph for each step. */
  const steps = async (p, name, list, each) => {
    for (const [i, x] of list.entries()) {
      await each(x, i); await site(p, "level.value = x", loud[i % loud.length]); await wait(p, 130);
      await p.screenshot({ path: `${dir}${name}-${i}.jpg`, type: "jpeg", quality: 88 });
    }
    record(name, { n: list.length, url: decodeURI(new URL(p.url()).pathname) });
  };
  const DUHA = [1, 3, 5, 5, 5, 4, 4, 4, 4, 4, 5], AT = (from, to) => DUHA.flatMap((n, i) => (i + 1 >= from && i + 1 <= to ? Array.from({ length: n }, (_, w) => ({ ayah: i + 1, word: w + 1 })) : []));
  const ayahs = (n) => Array.from({ length: n }, (_, i) => i + 1), RANGE = { surah: 93, from: 1, to: 11 };
  const miss = [{ id: "a", ayah: 4, word: 3, kind: "missed", sure: true }, { id: "b", ayah: 6, word: 3, kind: "wrong", sure: true }, { id: "c", ayah: 8, word: 2, kind: "missed", sure: true }];
  return {
    async "new-recite"() {
      const p = await visit(BIG);
      await open(p, "/quran"); await still(p);
      const mic = btn(p, "اتلُ لتُفتح السورة", true);
      await snap(p, "index", { mic, field: p.locator("main input").first() });
      await mic.click(); await wait(p, 600); const line = (x) => dialog(p).locator("li").filter({ hasText: x }).first();
      await snap(p, "intro", { keeps: line("صوتك يبقى"), offline: line("دون إنترنت"), hafs: line("برواية حفص"), get: dialog(p).getByRole("button", { name: /تنزيل/ }) });
      await set(p, { status: "ready" }); await wait(p, 500); await snap(p, "ready", { go: p.locator(bar).getByRole("button", { name: "ابدأ" }) });
      await set(p, { status: "listening", place: "searching", range: null, cursor: null }); await wait(p, 300); await snap(p, "any", { any: p.locator(bar) });
      await steps(p, "hear", Array(16).fill(0), async () => {});
      await set(p, { range: RANGE, goTo: "/surah/93/1", place: "following", cursor: { ayah: 1, word: 1 }, ayahs: [1] }); await p.locator("[data-key='93:1']").first().waitFor(); await p.evaluate(() => document.fonts.ready); await wait(p, 2500);
      await snap(p, "opened", { first: p.locator("[data-key='93:1']").first(), bar: p.locator(bar) }, { neat: false });
      await steps(p, "words", AT(1, 3), async (c) => set(p, { cursor: c, ayahs: ayahs(c.ayah) }));
      await snap(p, "before", {}, { neat: false });
      await steps(p, "slip", [{ ayah: 4, word: 1 }, { ayah: 4, word: 2 }, { ayah: 4, word: 4 }], async (c) => set(p, { cursor: c, ayahs: ayahs(4) }));
      // Its word is wholly red once the next ayah has begun.
      await set(p, { cursor: { ayah: 5, word: 1 }, ayahs: ayahs(5), mistakes: miss.slice(0, 1) }); await wait(p, 700);
      await snap(p, "miss", { bad: word(p, "93:4", 3), badBar: p.locator(bar), badAyah: p.locator("[data-key='93:4']").first() }, { neat: false });
      await set(p, { cursor: { ayah: 8, word: 4 }, ayahs: ayahs(8), mistakes: miss, status: "done" }); await wait(p, 900);
      await snap(p, "result", { result: dialog(p), list: dialog(p).locator("ul").first(), review: dialog(p).getByRole("button", { name: "أضف آياتها إلى المراجعة" }) });
      // The marks stay on the page once the list is closed.
      await p.keyboard.press("Escape"); await wait(p, 700); await still(p); await snap(p, "marked", {}, { neat: false });
    },
    async "new-memo"() {
      const p = await visit({ ...BIG, autoFollow: false }); await open(p, "/surah/93"); await still(p);
      const memo = p.locator("button[aria-pressed]").filter({ has: p.locator("svg.lucide-eye-off") }).first();
      await snap(p, "shown", { memo }, { neat: false });
      await site(p, "settings.getState().set({ hideText: true })"); await wait(p, 900); await snap(p, "hidden", {}, { neat: false });
      await set(p, { status: "listening", range: RANGE, place: "following", cursor: { ayah: 1, word: 1 }, ayahs: [1] }); await wait(p, 500);
      await steps(p, "reveal", AT(1, 4), async (c) => { await site(p, "for (let a = 1; a < x.ayah; a++) memo.getState().reveal(`93:${a}`, 99); memo.getState().reveal(`93:${x.ayah}`, x.word)", c); await set(p, { cursor: c, ayahs: ayahs(c.ayah) }); });
    },
    async "new-habits"() {
      const p = await visit(BIG); await p.context().grantPermissions(["notifications"]); await open(p, "/habits"); await still(p);
      const tile = (x) => p.locator("main button[aria-pressed]").filter({ hasText: x }).first(), T = { salat: tile("الصلوات الخمس"), quran: tile("ورد القرآن"), morning: tile("أذكار الصباح"), water: tile("شرب الماء") };
      await snap(p, "pick", { ...T, own: p.locator("main button").filter({ hasText: "عادة من عندك" }).first() });
      for (const [i, k] of Object.keys(T).entries()) { await T[k].click(); await still(p); await snap(p, `pick-${i + 1}`, i === 3 ? { add: p.getByRole("button", { name: /^أضف/ }).last() } : {}); }
      await p.getByRole("button", { name: /^أضف/ }).last().click(); await still(p); await wait(p, 500); await snap(p, "picked");
      await btn(p, "إضافة عادات").click(); await wait(p, 600); await dialog(p).locator("button").filter({ hasText: "عادة من عندك" }).click(); await wait(p, 500);
      const name = dialog(p).locator("input").first(); await snap(p, "form-0", { name });
      for (const [i, x] of ["قراءة", "قراءة عشر", "قراءة عشر صفحات"].entries()) { await name.fill(x); await snap(p, `form-${i + 1}`, { formTime: dialog(p).locator("input[type=time]").first() }); }
    },
    async "new-track"() {
      const p = await visit(BIG); await p.context().grantPermissions(["notifications"]);
      await p.evaluate(() => {
        const day = (b) => { const d = new Date(Date.now() - b * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, all = [0, 1, 2, 3, 4, 5, 6];
        const habits = [["salat", "22:00"], ["quran", "20:30"], ["morning", "07:30"], ["water", "11:00"], ["walk", "18:00"]].map(([preset, time], i) => ({ id: `h${i}`, preset, days: all, time, created: day(88) }));
        habits.push({ id: "own", name: "قراءة عشر صفحات", days: all, time: "21:00", created: day(60) });
        const log = {}; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 1; i < 88; i++) log[day(i)] = habits.filter((h, k) => (k < 2 && i < 24) || r() < [0.93, 0.88, 0.8, 0.7, 0.55, 0.6][k] - (i > 45 ? 0.2 : 0) + ([2, 4].includes(new Date(Date.now() - i * 864e5).getDay()) ? 0.12 : 0)).map((h) => h.id);
        log[day(1)] = habits.map((h) => h.id); log[day(3)] = habits.map((h) => h.id); log[day(0)] = ["h2", "h3"];
        localStorage["rahiquna-habits"] = JSON.stringify({ state: { habits, log, reminded: habits.map((h) => `${day(0)}|${h.id}|${h.time}`) }, version: 1 });
      });
      await open(p, "/habits"); await still(p);
      const row = (x) => p.locator("main li").filter({ hasText: x }).first(), tick = (x) => row(x).locator("button[aria-pressed]");
      await snap(p, "list", { week: p.getByRole("group", { name: "آخر سبعة أيام" }), rowSalat: row("الصلوات الخمس"), tickSalat: tick("الصلوات الخمس"), tickQuran: tick("ورد القرآن"), statsTab: p.locator("main [role=radio]").nth(1), ics: btn(p, "التذكير والموقع مغلق") });
      await tick("ورد القرآن").click(); await still(p); await snap(p, "tick-1"); await tick("الصلوات الخمس").click(); await still(p); await snap(p, "tick-2");
      await row("الصلوات الخمس").locator("button").first().click(); await wait(p, 700); await still(p); const D = dialog(p);
      await snap(p, "details", { runs: D.locator("dl").first(), month: around(await D.locator("dl").first().boundingBox().then((b) => ({ ...b, y: b.y + b.height + 14 })), await D.getByText("المس يومًا").first().boundingBox()) });
      await btn(p, "تعديل").click(); await wait(p, 500); await snap(p, "edit", { when: dialog(p).locator("input[type=time]").first(), whenRow: dialog(p).locator("input[type=time]").first().locator("xpath=ancestor::*[.//text()[contains(.,'وقت التذكير')]][1]") });
      await p.keyboard.press("Escape"); await wait(p, 600); await btn(p, "التذكير والموقع مغلق").click(); await wait(p, 600); await snap(p, "ics", { calendar: btn(p, "تنزيل ملف التقويم") }); await p.keyboard.press("Escape"); await wait(p, 500);
      await p.locator("main [role=radio]").nth(1).click(); await still(p); const per = (i) => p.getByRole("radiogroup", { name: "الفترة" }).getByRole("radio").nth(i);
      await snap(p, "st-7", { p30: per(1), p90: per(2), tiles: p.locator("main dl").first(), chart: p.locator("main section").first() });
      await per(1).click(); await still(p); await wait(p, 300); await snap(p, "st-30", { byHabit: p.getByText("حسب العادة").locator("xpath=ancestor::section[1]"), per30: p.getByRole("radiogroup", { name: "الفترة" }) });
      await scroll(p, "st-down", 420, 16); await snap(p, "st-low", { byDay: p.getByText("حسب أيام الأسبوع").locator("xpath=ancestor::section[1]"), best: p.getByText(/أفضل يوم/).first() }); await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await per(2).click(); await still(p); await wait(p, 300); await snap(p, "st-90");
      await open(p, "/library?tab=habits"); await still(p); await snap(p, "library", { libTab: p.locator("main a, main button").filter({ hasText: "العادات" }).first() });
      await open(p, "/"); const card = p.locator("main a[href='/habits']").first(); await card.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 420, behavior: "instant" })); await still(p); await snap(p, "home", { card });
    },
  };
};
