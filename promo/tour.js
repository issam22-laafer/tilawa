/* global FILM -- the timeline, the boxes and the words, put there by make.mjs */
const { lang, chapters, captions, A, B, beats, items, T } = FILM;
const rtl = lang === "ar";
document.documentElement.lang = lang;
const $ = (id) => document.getElementById(id);
const W = {
  en: { tab: "New tab", name: "Rahiquna", reciters: "reciters", free: "A free Chrome extension", for: ["Quran", "Prayer", "Adhkar"], no: ["No account", "No ads", "No tracking", "100% free"], add: "Add to Chrome", where: "Free on the <b>Chrome Web Store</b>" },
  fr: { tab: "Nouvel onglet", name: "Rahiquna", reciters: "récitateurs", free: "Une extension Chrome gratuite", for: ["Coran", "Prière", "Adhkar"], no: ["Aucun compte", "Aucune publicité", "Aucun suivi", "100 % gratuit"], add: "Ajouter à Chrome", where: "Gratuit sur le <b>Chrome Web Store</b>" },
  ar: { tab: "تبويب جديد", name: "رحيقنا", reciters: "قارئًا", free: "إضافة مجانية لمتصفح كروم", for: ["القرآن", "الصلاة", "الأذكار"], no: ["بلا حساب", "بلا إعلانات", "بلا تتبّع", "مجّانًا تمامًا"], add: "أضفها إلى كروم", where: "مجّانًا في <b dir=ltr>Chrome Web Store</b>" },
}[lang];
const TOUR = `build/tour-${lang}/`, OLD = `build/shots-${lang}/`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const io = (p) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);
const out = (p) => 1 - (1 - p) ** 4;
const back = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
const go = (t, at, d, ease = out) => ease(clamp((t - at) / d));
const between = (t, a, b, din = 0.3, dout = 0.3) => go(t, a, din) * (1 - go(t, b, dout));
/** Values moving from stop to stop: [when, values, how long]. */
const path = (t, stops, ease = io) => stops.reduce((v, [at, to, d]) => (t < at ? v : v.map((x, i) => lerp(x, to[i], go(t, at, d, ease)))), stops[0][1]);
const show = (e, o) => { e.style.opacity = o; e.style.visibility = o > 0.002 ? "visible" : "hidden"; };
const place = (e, b) => Object.assign(e.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.width}px`, height: `${b.height}px` });
const mid = (b) => [b.x + b.width / 2, b.y + b.height / 2];
const mx = (x, w = 0) => (rtl ? 1440 - x - w : x);

const pending = new Set();
const files = new WeakMap();
function put(img, file) {
  if (files.get(img) === file) return;
  files.set(img, file);
  img.src = file;
  pending.add(img);
}

// ——— Which part is on screen: each one from its beat to the next part ———
const STAGES = beats.filter((b) => b.stage).map((b, i, all) => ({ ...b, end: all[i + 1]?.t ?? 1e9 }));
const FACES = { page: "stagePage", side: "side", work: "work", fan: "fan", logo: "logo", title: "title", big: "big", end: "end" };
const stageAt = (t) => STAGES.findLast((s) => t >= s.t) ?? STAGES[0];
function stages(t) {
  const now = stageAt(t), i = STAGES.indexOf(now), was = STAGES[i - 1];
  // The new part comes over the one before, which stays whole under it meanwhile.
  const p = i ? go(t, now.t, 0.35) : 1;
  for (const [name, id] of Object.entries(FACES)) {
    const e = $(id), on = name === now.stage, under = p < 1 && was?.stage === name;
    show(e, on ? (under ? 1 : p) : under ? 1 : 0);
    e.style.zIndex = on ? 2 : 1;
  }
  return now;
}
/** The beats of one part that have what is asked, each with the start of its own stretch of that part. */
const ofStage = (stage, key) => {
  let on;
  return beats.flatMap((b) => { if (b.stage) on = b; return on?.stage === stage && key in b ? [{ ...b, begins: on.t, first: b === on }] : []; });
};

// ——— The page ———
$("list").style.left = rtl ? "940px" : "120px";
const PAGE = { shots: ofStage("page", "shot"), cams: ofStage("page", "cam"), spots: ofStage("page", "spot"), seqs: ofStage("page", "seq"), taps: ofStage("page", "tap") };
// Those of the beginning, then those of the tour.
const TABS = [{ in: -1, tab: "blank", before: true }, { in: -1 }, ...beats.filter((b) => b.tab).map((b) => ({ in: b.t, tab: b.tab, before: b.t < A["newtab@"] }))].map((x) => {
  const e = document.createElement("div");
  e.className = "tab";
  e.dir = rtl ? "rtl" : "ltr";
  e.innerHTML = x.tab === "blank" ? `<b></b>${W.tab}` : `<img src="../extension/icons/icon-32.png">${W.name}`;
  $("bar").append(e);
  return { ...x, e };
});
for (let i = 0; i < 3; i++) { const d = document.createElement("div"); d.className = "dot"; d.style.left = `${mx(18 + i * 21, 12)}px`; $("bar").append(d); }
const openTabs = (t) => TABS.filter((x) => !!x.before === t < A["newtab@"]);
/** How wide a tab is: narrower when they are many, as in Chrome. */
const tabWidth = (t) => Math.min(210, 1290 / Math.max(1, openTabs(t).reduce((n, x) => n + go(t, x.in, 0.22), 0)));
const plusOf = (t) => mx(98 + tabWidth(t) * openTabs(t).reduce((n, x) => n + go(t, x.in, 0.22), 0), 28);
function tabs(t) {
  const list = openTabs(t), each = tabWidth(t), on = list.findLast((x) => t >= x.in);
  let x = 92;
  for (const tab of TABS) {
    const { e, in: at } = tab, wide = list.includes(tab) ? Math.max(0, each * go(t, at, 0.22) - Math.min(3, each / 8)) : 0;
    Object.assign(e.style, { left: `${mx(x, wide)}px`, width: `${wide}px`, padding: `0 ${Math.min(12, wide / 5)}px`, visibility: wide > 8 ? "visible" : "hidden" });
    e.classList.toggle("on", tab === on);
    if (wide) x += wide + Math.min(3, each / 8);
  }
  $("plus").style.left = `${plusOf(t)}px`;
}
// The list of surahs once it is searched: its field and the one found, on the same foot.
{
  const { surahList: l, surahFound: f } = B.page, y = f.y - 48;
  B.page.surahShort = { x: l.x, y, width: l.width, height: l.y + l.height - y };
}
const pageBox = (k) => { if (!B.page[k]) throw new Error(`No box ${k}`); return B.page[k]; };
/** The point held at (960, 470) and how close. Never beyond the page's sides, nor far above its bar. */
function camOf(cam) {
  if (cam === "whole") return [720, 361, Math.log(0.965)];
  if (cam === "bar") return [720, 372, Math.log(1.03)];
  // The ayah, the dua and the hadith together.
  if (cam === "three") return [720, 505, Math.log(1.3)];
  if (cam === "sun") return [mx(505), 165, Math.log(1.86)];
  if (cam === "voices") return [mx(990), mid(B.old.list)[1], Math.log(2.1)];
  const [key, z] = cam, [x, y] = mid(pageBox(key)), half = 960 / z;
  return [half < 720 ? clamp(x, half - 20, 1460 - half) : 720, z > 1.3 ? Math.max(y, 470 / z - 60) : 403, Math.log(z)];
}
const CAMERA = PAGE.cams.flatMap((b) => {
  const move = [b.first ? b.begins - 0.3 : b.t - 0.12, camOf(b.cam), b.first ? 0.01 : (b.slow ?? 0.85)];
  // The sun goes on, and the camera with it.
  return b.cam === "sun" ? [move, [b.t + 1, [mx(935), 165, Math.log(1.86)], 1.9]] : [move];
});
const SKY = ["clock", "nextIn", "date", "kahf", "fast", "weather", "search", "shortcuts", "shortcutsNow", "offline"];
const COVER = PAGE.cams.map((b) => { const on = b.cam === "sun" || SKY.includes(b.cam[0]); return [b.first ? b.begins - 0.3 : on ? b.t : b.t + 0.3, [on ? 1 : 0], b.first ? 0.01 : 0.35]; });
const VIEW = { x: 0, y: 0, z: 1 };
const inFrame = (x, y) => [960 + (x - VIEW.x) * VIEW.z, 470 + (y - VIEW.y) * VIEW.z];
const grow = (b, d) => [b.x - d, b.y - d / 1.5, b.width + 2 * d, b.height + (2 * d) / 1.5];
/** The rectangle to look at, and how much the rest is paler. */
function spotAt(t, stage, list, boxOf, by) {
  const i = list.findLastIndex((b) => t >= b.t - 0.1);
  // A spot belongs to its own stretch: when the same part comes back, it starts clear.
  if (i < 0 || list[i].begins !== STAGES.findLast((s) => s.stage === stage && t >= s.t)?.t) return [undefined, 0];
  const now = list[i], was = list[i - 1], joined = now.spot && was?.spot && was.begins === now.begins;
  const p = go(t, now.t - 0.1, 0.4, io);
  // The city stands right after the date: no room on its side.
  const around = (k) => { const [x, y, w, h] = grow(boxOf(k), by); return k === "date" ? [rtl ? x + by + 4 : x, y, w - by - 4, h] : [x, y, w, h]; };
  const key = now.spot ?? was?.spot ?? list.find((b) => b.spot).spot, box = around(key);
  if (joined) return [box.map((v, k) => lerp(around(was.spot)[k], v, p)), 1];
  if (!now.spot) return [box, was?.spot && was.begins === now.begins ? 1 - p : 0];
  return [box, p];
}
const SUNS = B.old.suns;
place($("sun"), { ...B.old.sky, x: 0, width: 1440 });
place($("tap"), { x: B.old.tasbih.x - 6, y: B.old.dock.y + 2, width: B.old.tasbih.width + 12, height: B.old.dock.height - 4 });
place($("reciters"), B.old.list);
function page(t) {
  const [x, y, lz] = path(t, CAMERA), z = Math.exp(lz);
  Object.assign(VIEW, { x, y, z });
  $("world").style.transform = `translate(960px, 470px) scale(${z}) translate(${-x}px, ${-y}px)`;
  const near = clamp((z - 1.13) / 0.2);
  for (const id of ["ground", "ground2"]) show($(id), near);
  show($("win"), 1 - near);
  tabs(t);
  // The photograph, over the one before it.
  const i = Math.max(0, PAGE.shots.findLastIndex((b) => t >= b.t)), now = PAGE.shots[i], was = PAGE.shots[i - 1] ?? now;
  const file = (x) => (x.shot === "blank" ? "blank.svg" : `${TOUR}${x.shot}.jpg`);
  put($("shot"), file(now));
  put($("before"), file(was));
  const from = now.click && now.click !== "+" ? mid(pageBox(now.click)) : [plusOf(now.t), -30];
  const p = now.first ? 1 : now.how ? go(t, now.t, 0.75, io) : go(t, now.t, 0.16);
  show($("shot"), now.how ? (p > 0 ? 1 : 0) : p);
  $("shot").style.clipPath = now.how && p < 1 ? `circle(${p * 1700}px at ${from[0]}px ${from[1]}px)` : "none";
  const night = now.night ? go(t, now.t + 0.1, 0.5) : 0;
  $("bar").style.filter = night ? `invert(${night}) hue-rotate(180deg) saturate(${1 - 0.7 * night})` : "none";
  // The sun over the day, until the hour of the photographs.
  const seq = PAGE.seqs.findLast((b) => t >= b.t), sunny = seq?.seq === "sun";
  if (sunny) put($("sun"), `${OLD}sun-${Math.round(clamp((t - seq.t - 0.75) * 30, 0, Math.min(SUNS - 1, 62)))}.jpg`);
  show($("sun"), sunny ? go(t, seq.t, 0.25) : 0);
  // Under the sky nothing, when it is looked at closely: a verse is never cut in two.
  const [bare] = path(t, COVER);
  show($("cover"), bare);
  $("cover").style.top = `${now.shot === "kahf" || now.shot === "fast" ? 338 : 312}px`;
  // The reciters.
  const panel = PAGE.seqs.filter((b) => b.seq === "voices").reduce((m, b) => m + between(t, b.t, PAGE.seqs[PAGE.seqs.findIndex((q) => q.t === b.t) + 1].t, 0.5, 0.35), 0);
  const opened = PAGE.seqs.find((b) => b.seq === "voices"), closed = PAGE.seqs[PAGE.seqs.indexOf(opened) + 1].t;
  put($("voices"), `${OLD}voices.jpg`);
  put($("reciters"), `${OLD}list-${Math.round(29 * go(t, opened.t + 0.5, closed - opened.t - 0.8, io))}.jpg`);
  for (const id of ["voices", "reciters"]) { show($(id), panel > 0 ? 1 : 0); $(id).style.transform = `translateX(${(1 - panel) * (rtl ? -400 : 400)}px)`; }
  $("voices").style.clipPath = rtl ? "inset(0 1040px 0 0)" : "inset(0 0 0 1040px)";
  show($("veil"), 0.94 * panel);
  show($("veil2"), 0.94 * panel);
  show($("fade"), near * (1 - 0.999 * panel));
  const o = between(t, opened.t + 0.35, closed - 0.05, 0.35, 0.2);
  show($("count"), o);
  const n = Math.round(lerp(1, 26, go(t, opened.t + 0.4, 1.3, (q) => 1 - (1 - q) ** 2)));
  $("count").firstChild.textContent = rtl ? String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : n;
  $("count").lastChild.textContent = W.reciters;
  Object.assign($("count").style, { left: rtl ? "890px" : "30px", top: "230px", transform: `translateY(${(1 - o) * 40}px)` });
  // The beads.
  const bead = PAGE.taps.findLast((b) => t >= b.t)?.tap ?? 0;
  if (bead) put($("tap"), `${OLD}tap-${27 + bead}.jpg`);
  show($("tap"), bead ? 1 : 0);
  const [box, dim] = spotAt(t, "page", PAGE.spots, pageBox, 8);
  if (box) place($("spot"), { x: box[0], y: box[1], width: box[2], height: box[3] });
  show($("spot"), dim);
  return panel;
}

// ——— The popup, beside the list of what it does ———
const SIDE = { shots: ofStage("side", "shot"), cams: ofStage("side", "cam"), spots: ofStage("side", "spot"), cards: ofStage("side", "card"), keys: ofStage("side", "keys") };
const popBox = (k) => { if (!B.popup[k]) throw new Error(`No box ${k}`); return B.popup[k]; };
const POPUP_X = rtl ? 520 : 1400;
/** The popup's height held at 480, and how close; the popup always fills the height. */
const popCam = (cam) => { if (cam === "whole") return [300, Math.log(1.42)]; const [k, z] = cam; return [clamp(mid(popBox(k))[1], 426 / z, 600 - 426 / z), Math.log(z)]; };
const POPCAM = SIDE.cams.map((b) => [b.first ? b.begins - 0.3 : b.t - 0.12, popCam(b.cam), b.first ? 0.01 : 0.8]);
const POP = { y: 300, z: 1.42 };
const inPopup = (x, y) => [POPUP_X + (x - 190) * POP.z, 480 + (y - POP.y) * POP.z];
const CHECK = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="#2b5d4a"/><path d="M13 22.5l6.5 6.5L31.5 16" fill="none" stroke="#f7f2e8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/></svg>';
const ROWS = items.map((x) => { const e = document.createElement("p"); e.dir = rtl ? "rtl" : "ltr"; e.innerHTML = `${CHECK}<span></span>`; e.lastChild.textContent = x.text; $("rows").append(e); return { ...x, e }; });
$("side").querySelector("h2").dir = rtl ? "rtl" : "ltr";
const [popWas, popNow, popSpot] = $("popup").children;
const KEYS = ["Ctrl", "Shift", "Y"].map((k, i) => { const e = document.createElement("div"); e.className = "key"; e.textContent = k; e.style.width = `${[210, 230, 160][i]}px`; $("side").append(e); return e; });
function side(t) {
  const chapter = chapters.findLast((c) => t >= c.at) ?? chapters[0];
  $("side").querySelector("h2").textContent = chapter.title;
  const mine = ROWS.filter((r) => r.chapter === chapter.id);
  const up = mine.reduce((n, r, i) => n + (i >= 8 ? go(t, r.t - 0.1, 0.5, io) : 0), 0);
  const last = mine.findLastIndex((r) => t >= r.t);
  for (const r of ROWS) {
    const i = mine.indexOf(r), p = i < 0 ? 0 : go(t, r.t, 0.45, back), old = i >= 0 && i < last ? go(t, mine[i + 1].t, 0.3) : 0;
    show(r.e, i < 0 ? 0 : go(t, r.t, 0.18) * clamp(i - up + 1));
    if (i < 0) continue;
    Object.assign(r.e.style, { top: `${(i - up) * 82}px`, transform: `translateX(${(1 - p) * (rtl ? 60 : -60)}px)`, color: old > 0.5 ? "#6f675b" : "#1e1c18", fontWeight: i === last ? 600 : 400 });
    r.e.querySelector("path").style.strokeDashoffset = 1 - go(t, r.t + 0.1, 0.35);
  }
  const card = SIDE.cards.findLast((b) => t >= b.t), keys = SIDE.keys.findLast((b) => t >= b.t);
  // A notification, or the keys, in the popup's place.
  const away = Math.max(card?.card && card.begins === stageAt(t).t ? go(t, card.t, 0.3) : card && !card.card ? 1 - go(t, card.t, 0.3) : 0, keys?.keys != null ? go(t, keys.t, 0.3) : keys ? 1 - go(t, keys.t, 0.3) : 0);
  const [y, lz] = path(t, POPCAM), z = Math.exp(lz);
  Object.assign(POP, { y, z });
  const [left, top] = inPopup(0, 0);
  $("popup").style.transform = `translate(${left}px, ${top}px) scale(${z})`;
  place($("frame"), { x: left, y: top, width: 380 * z, height: 600 * z });
  $("frame").style.borderRadius = `${16 * z}px`;
  const i = Math.max(0, SIDE.shots.findLastIndex((b) => t >= b.t)), now = SIDE.shots[i], was = SIDE.shots[i - 1] ?? now;
  put(popNow, `${TOUR}${now.shot}.jpg`);
  put(popWas, `${TOUR}${was.shot}.jpg`);
  show(popNow, now.first ? 1 : go(t, now.t, 0.16));
  const [box, dim] = spotAt(t, "side", SIDE.spots, popBox, 6);
  if (box) place(popSpot, { x: box[0], y: box[1], width: box[2], height: box[3] });
  show(popSpot, dim);
  show($("popup"), 1 - away);
  show($("frame"), 1 - away);
  const shown = keys?.keys != null ? go(t, SIDE.keys.find((b) => b.keys === 0).t, 0.4, back) : 0;
  KEYS.forEach((e, k) => {
    const pressed = SIDE.keys.find((b) => b.keys === k + 1), down = go(t, pressed.t - 0.05, 0.12);
    show(e, keys?.keys != null ? clamp(shown) : 0);
    Object.assign(e.style, { left: `${POPUP_X - 324 + [0, 234, 488][k]}px`, top: "520px", transform: `translateY(${(1 - shown) * 60 + down * 8}px)`, borderBottomWidth: `${12 - 8 * down}px`, background: down > 0.5 ? "#2b5d4a" : "#fffdf8", color: down > 0.5 ? "#f7f2e8" : "#1e1c18" });
  });
}

// ——— Notifications ———
function fill(e, x) {
  const plain = !("quran" in x);
  const key = x.title + x.text;
  if (e.dataset.key === key) return;
  e.dataset.key = key;
  e.className = `note${plain ? " plain" : ""}`;
  e.dir = rtl ? "rtl" : "ltr";
  e.innerHTML = '<header><img src="../extension/icons/icon-128.png"><span></span></header><p></p>' + (plain ? "" : "<footer><span></span><span></span></footer>");
  e.querySelector("header span").textContent = x.title;
  const p = e.querySelector("p");
  p.textContent = x.text;
  if (!plain) { p.dir = "rtl"; if (x.quran) p.className = "quran"; e.querySelectorAll("footer span").forEach((s, i) => (s.textContent = [T.another, T.save][i])); }
  const img = e.querySelector("img");
  pending.add(img);
}
const WORK = STAGES.find((s) => s.stage === "work");
const NOTES = [
  { t: A.note + 0.6, end: A.dua2 + 0.2, x: T.ayah, at: [970, 110] },
  { t: A.dua2 + 0.15, end: WORK.end, x: T.dua, at: [970, 110] },
  ...SIDE.cards.filter((b) => b.card).map((b) => ({ t: b.t, end: beats.find((q) => q.t > b.t && "card" in q)?.t ?? 1e9, x: T[b.card], at: [POPUP_X - 430, 370], small: true })),
  ...beats.filter((b) => b.keysCard).map((b) => ({ t: b.t, end: beats.find((q) => q.t > b.t && q.keys === null).t, x: T[b.keysCard], at: [POPUP_X - 430, 170], small: true })),
].map((n) => ({ ...n, end: Math.min(n.end, STAGES.find((s) => s.t > n.t)?.t ?? 1e9) }));
function notes(t) {
  // Two at most: the one that comes and the one that leaves.
  const live = NOTES.map((n, i) => ({ ...n, i })).filter((n) => t >= n.t && t < n.end + 0.3);
  for (const [k, id] of ["noteA", "noteB"].entries()) {
    const n = live.find((x) => x.i % 2 === k), e = $(id);
    if (!n) { show(e, 0); continue; }
    fill(e, n.x);
    const p = go(t, n.t, 0.5, back);
    show(e, go(t, n.t, 0.15) * (1 - go(t, n.end, 0.22)));
    Object.assign(e.style, { left: `${n.at[0]}px`, top: `${n.at[1]}px`, zIndex: 5, transform: `translateX(${(1 - p) * (n.small ? (rtl ? -260 : 260) : 420)}px)` });
  }
}
const LINES = [[0, 380, 34], [80, 960], [122, 1010], [164, 900], [206, 560], [276, 940], [318, 1020], [360, 870], [402, 980], [444, 420], [514, 990], [556, 930], [598, 700]].map(([y, w, h = 18], i) => {
  const e = document.createElement("div");
  e.className = "l";
  Object.assign(e.style, { top: `${y + 130}px`, height: `${h}px`, [rtl ? "right" : "left"]: "330px", background: i ? "#d3cdc0" : "#a89f8e" });
  $("doc").append(e);
  return { e, w };
});
for (let i = 0; i < 6; i++) { const e = document.createElement("div"); e.className = "l"; Object.assign(e.style, { top: `${110 + i * 46}px`, width: `${[130, 150, 110, 140, 120, 90][i]}px`, [rtl ? "right" : "left"]: "40px", background: "#dcd6ca" }); $("doc").append(e); }
$("doc").querySelector(".side").style[rtl ? "right" : "left"] = 0;
function work(t) {
  Object.assign($("doc").style, { transform: `scale(${1 + 0.06 * go(t, NOTES[0].t - 0.3, 1.2, io)})`, transformOrigin: "100% 0", filter: `blur(${3 * go(t, NOTES[0].t - 0.1, 0.6)}px)` });
  LINES.forEach(({ e, w }, i) => (e.style.width = `${w * clamp((t - WORK.t) * 5 + 4 - i)}px`));
}

// ——— The name and the titles ———
const STAR = "57.46,32 50,39.46 50,50 39.46,50 32,57.46 24.54,50 14,50 14,39.46 6.54,32 14,24.54 14,14 24.54,14 32,6.54 39.46,14 50,14 50,24.54";
const marks = [$("logo").querySelector("svg"), $("mark")].map((svg) => {
  const [star, drop] = svg.children;
  for (const [k, v] of Object.entries({ points: STAR, fill: "none", stroke: "#1e1c18", "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round", pathLength: 1, "stroke-dasharray": 1 })) star.setAttribute(k, v);
  for (const [k, v] of Object.entries({ fill: "#2b5d4a", d: "M32 20.5C36.6 26.4 39.5 30.3 39.5 34.5a7.5 7.5 0 0 1-15 0C24.5 30.3 27.4 26.4 32 20.5Z" })) drop.setAttribute(k, v);
  return { svg, star, drop };
});
function mark({ svg, star, drop }, t, at, said) {
  star.style.strokeDashoffset = 1 - go(t, at, 0.8, io);
  svg.style.transform = `rotate(${(1 - go(t, at, 1.2)) * -45}deg)`;
  show(drop, go(t, said, 0.12));
  drop.style.transform = `translateY(${(1 - go(t, said, 0.5, back)) * -16}px)`;
}
$("logo").querySelector("p").textContent = $("name").textContent = W.name;
const [NAME, FREE] = $("logo").querySelectorAll("p");
FREE.textContent = W.free;
const FOR = W.for.map((x, i) => { const e = document.createElement("span"); e.textContent = x; $("for").append(e); return { e, at: A[`w${i + 1}`] - 0.05 }; });
FREE.dir = $("for").dir = rtl ? "rtl" : "ltr";
$("title").querySelector("h1").dir = rtl ? "rtl" : "ltr";
$("steps").dir = rtl ? "rtl" : "ltr";
const TITLES = chapters.filter((c) => c.title);
$("steps").innerHTML = TITLES.map(() => "<b></b>").join("");
function titles(t) {
  const logo = STAGES.find((s) => s.stage === "logo").t;
  mark(marks[0], t, logo + 0.05, A.brand + 0.05);
  for (const [e, at] of [[NAME, A.brand + 0.1], [FREE, A.brand + 1.1], ...FOR.map((x) => [x.e, x.at])]) {
    show(e, go(t, at, 0.3));
    e.style.transform = `translateY(${(1 - go(t, at, 0.6)) * 36}px)`;
  }
  const c = TITLES.findLast((x) => t >= x.at);
  if (!c) return;
  const h = $("title").querySelector("h1"), p = go(t, c.at + 0.05, 0.6);
  h.textContent = c.title;
  h.style.transform = `translateY(${(1 - p) * 60}px)`;
  [...$("steps").children].forEach((b, i) => b.style.setProperty("--p", `${100 * (i < TITLES.indexOf(c) ? 1 : i > TITLES.indexOf(c) ? 0 : go(t, c.at + 0.2, 0.8, io))}%`));
}

// ——— Three languages, and the promises ———
const WINDOWS = [["ar", "العربية"], ["en", "English"], ["fr", "Français"]].map(([l, label]) => {
  const e = document.createElement("figure"), s = document.createElement("span");
  e.innerHTML = '<i style="left:16px"></i><i style="left:34px"></i><i style="left:52px"></i><img>';
  put(e.querySelector("img"), `${TOUR}in-${l}.jpg`);
  s.textContent = label;
  $("fan").append(e, s);
  return { e, s, at: A[l] };
});
$("fan").style.background = "var(--desk)";
function fan(t) {
  const far = rtl ? [960, 1280, 1500, 420, -320] : [960, 640, 420, 1500, 320];
  const x = [path(t, [[0, [far[0]], 0.1], [A.en - 0.15, [far[1]], 0.5], [A.fr - 0.15, [far[2]], 0.5]])[0], 960 + (1 - go(t, A.fr - 0.15, 0.5, io)) * far[4], far[3]];
  WINDOWS.forEach(({ e, s, at }, i) => {
    const p = go(t, at - 0.15, 0.55), size = i === 1 ? 0.84 : lerp(0.92, 0.72, go(t, A.en - 0.15, 0.7, io));
    show(e, go(t, at - 0.15, 0.18));
    show(s, go(t, at + 0.05, 0.35));
    Object.assign(e.style, { left: 0, top: 0, zIndex: i === 1 ? 2 : 1, transform: `translate(${x[i] - 500}px, ${400 + (1 - p) * 260 - 298}px) scale(${size})` });
    Object.assign(s.style, { left: `${x[i] - 200}px`, top: "705px" });
  });
}
const PROMISES = [...$("big").children].map((p, i) => { p.textContent = W.no[i]; p.style.top = `${130 + i * 200}px`; p.dir = rtl ? "rtl" : "ltr"; return { p, at: A[`no${i}`] - 0.05 }; });
function promises(t) {
  PROMISES.forEach(({ p, at }, i) => {
    const q = go(t, at, 0.45, back);
    show(p, go(t, at, 0.15) * (i === 3 ? 1 : 1 - 0.6 * go(t, A.no3, 0.4)));
    p.style.transform = `translateY(${(1 - q) * 70}px) scale(${lerp(0.86, 1, q)})`;
    p.style.color = i === 3 ? "#2b5d4a" : "#1e1c18";
  });
}
$("add").textContent = W.add;
$("add").dir = $("where").dir = rtl ? "rtl" : "ltr";
$("where").innerHTML = `${W.where} &nbsp;·&nbsp; <span dir="ltr">rahiquna.com</span>`;
const PRESS = A.today + 0.15;
function end(t) {
  mark(marks[1], t, STAGES.at(-1).t + 0.05, A.name);
  show($("name"), go(t, A.name, 0.3));
  $("name").style.transform = `translateY(${(1 - go(t, A.name, 0.6)) * 40}px)`;
  const press = Math.sin(Math.PI * clamp((t - PRESS + 0.06) / 0.24));
  show($("add"), go(t, A.add2 - 0.05, 0.15));
  $("add").style.transform = `translateX(-50%) scale(${lerp(0.7, 1, go(t, A.add2 - 0.05, 0.45, back)) - 0.06 * press})`;
  show($("where"), go(t, PRESS + 0.1, 0.5));
}

// ——— The pointer: from one thing to press to the next ———
let part;
const CLICKS = beats.flatMap((b) => { if (b.stage) part = b; return b.click || b.point ? [{ t: b.t, on: b.click ?? b.point, press: !!b.click, stage: part.stage, begins: part.t }] : []; });
const where = (c, t) => {
  if (c.stage === "side") return inPopup(...mid(popBox(c.on)));
  if (c.on === "+") return inFrame(plusOf(Math.min(t, c.t - 0.01)) + 14, -62);
  const old = c.on === "tap" ? B.old.tap : pageBox(c.on);
  return inFrame(...mid(old));
};
function pointer(t) {
  const now = stageAt(t), e = $("cursor"), r = $("ring");
  let x = 0, y = 0, o = 0, last = -9;
  if (now.stage === "end") {
    const p = go(t, PRESS - 0.8, 0.7, io);
    [x, y, o, last] = [lerp(1500, 1090, p), lerp(1000, 748, p), between(t, PRESS - 0.8, PRESS + 0.9, 0.25, 0.4), PRESS];
  } else {
    const mine = CLICKS.filter((c) => c.begins === now.t);
    const next = mine.find((c) => c.t > t), was = mine.findLast((c) => c.t <= t);
    if (was || next) {
      // It leaves in time to be there, sooner when the next press follows closely.
      const lead = next ? Math.min(0.6, was ? Math.max(0.12, next.t - was.t - 0.08) : 0.6) : 0;
      const p = next ? go(t, next.t - lead - 0.04, lead, io) : 0;
      const a = was ? where(was, t) : [rtl ? 700 : 1220, 760], b = next ? where(next, t) : a;
      [x, y] = [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
      const stays = was ? 1 - go(t, was.t + 0.5, 0.3) : 0, comes = next ? go(t, next.t - 0.75, 0.25) : 0;
      o = Math.max(stays, comes) * (1 - go(t, now.end - 0.1, 0.1));
      last = mine.findLast((c) => c.press && t >= c.t - 0.06)?.t ?? -9;
    }
  }
  const down = Math.sin(Math.PI * clamp((t - last + 0.06) / 0.18)), w = clamp((t - last) / 0.4);
  show(e, o);
  e.style.zIndex = r.style.zIndex = 9;
  e.style.transform = `translate(${x - 4}px, ${y - 1}px) scale(${1.25 - 0.2 * down})`;
  show(r, t >= last && w < 1 ? 0.55 * (1 - w) * o : 0);
  r.style.transform = `translate(${x - 60}px, ${y - 60}px) scale(${0.25 + 0.75 * out(w)})`;
}

// ——— The words ———
$("caption").dir = rtl ? "rtl" : "ltr";
$("caption").style.zIndex = 8;
$("fadeSide").style.zIndex = 3;
let current;
function caption(t, now, panel) {
  const quiet = ["logo", "title", "big", "end"];
  // A title or a promise is its own words, large.
  const c = quiet.includes(now.stage) ? undefined : captions.find((x) => t >= x.from - 0.1 && t < x.to && !quiet.includes(stageAt(x.from + 0.05).stage));
  show($("fadeSide"), now.stage === "side" ? go(t, now.t, 0.3) : 0);
  if (c !== current) {
    current = c;
    $("caption").textContent = c?.text ?? "";
  }
  if (!c) return show($("caption"), 0);
  show($("caption"), go(t, c.from - 0.1, 0.18) * (1 - go(t, c.to - 0.12, 0.12)));
  const p = now.stage === "page" ? panel : 0;
  $("caption").style.transform = `translateX(${(rtl ? 430 : -430) * p}px)`;
  $("caption").style.color = p > 0.35 ? "#f7f2e8" : "#1e1c18";
}

window.render = async (t) => {
  const now = stages(t);
  const on = (id) => $(id).style.visibility === "visible";
  const panel = on("stagePage") ? page(t) : 0;
  if (on("side")) side(t);
  if (on("work")) work(t);
  if (on("fan")) fan(t);
  if (on("logo") || on("title")) titles(t);
  if (on("big")) promises(t);
  if (on("end")) end(t);
  notes(t);
  pointer(t);
  caption(t, now, panel);
  const list = [...pending];
  pending.clear();
  await Promise.all(list.map((img) => img.decode()));
};
window.ready = (async () => { await Promise.all([document.fonts.ready, ...["400 20px Plex", "600 20px Plex", "20px Amiri", "20px AmiriQuran"].map((f) => document.fonts.load(f, "aبي"))]); await window.render(0); })();
