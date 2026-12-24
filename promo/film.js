/* global FILM -- the timeline, the boxes and the words, put there by make.mjs */
const { lang, scenes, captions, A, B, T } = FILM;
const rtl = lang === "ar";
document.documentElement.lang = lang;
const $ = (id) => document.getElementById(id);
const W = {
  en: { tab: "New tab", name: "Rahiquna", reciters: "reciters", no: ["No account", "No ads", "100% free"], add: "Add to Chrome", where: "Free on the <b>Chrome Web Store</b>" },
  ar: { tab: "تبويب جديد", name: "رحيقنا", reciters: "قارئًا", no: ["بلا حساب", "بلا إعلانات", "مجّانًا تمامًا"], add: "أضفها إلى كروم", where: "مجّانًا في <b dir=ltr>Chrome Web Store</b>" },
}[lang];
const SHOTS = `build/shots-${lang}/`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const io = (p) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);
const out = (p) => 1 - (1 - p) ** 4;
const back = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
/** How far along the moment t is in what starts at `at` and lasts `d`. */
const go = (t, at, d, ease = out) => ease(clamp((t - at) / d));
/** In at a, out at b. */
const between = (t, a, b, din = 0.3, dout = 0.3) => go(t, a, din) * (1 - go(t, b, dout));
/** One value moving from stop to stop: [when, value(s), how long]. */
const path = (t, stops, ease = io) => stops.reduce((v, [at, to, d]) => (t < at ? v : v.map((x, i) => lerp(x, to[i], go(t, at, d, ease)))), stops[0][1]);
const show = (e, o) => { e.style.opacity = o; e.style.visibility = o > 0.002 ? "visible" : "hidden"; };
const place = (e, b) => Object.assign(e.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.width}px`, height: `${b.height}px` });
const mid = (b) => [b.x + b.width / 2, b.y + b.height / 2];
/** Mirrors for Arabic, where the page starts from the right. */
const mx = (x, w = 0) => (rtl ? 1440 - x - w : x);

const pending = new Set();
const files = new WeakMap();
function put(img, file) {
  if (files.get(img) === file) return;
  files.set(img, file);
  img.src = SHOTS + file;
  pending.add(img);
}
for (const [id, f] of Object.entries({ main: "main", fresh0: "fresh-0", fresh1: "fresh-1", monthBox: "month", voices: "voices", light: `light-${lang}`, dark: `dark-${lang}`, sun: "sun-0", dock: "playing-0", tap: "tap-27", list: "list-0" })) put($(id), `${f}.jpg`);
place($("sun"), { ...B.sky, x: 0, width: 1440 });
place($("dock"), B.dock);
place($("tap"), { x: B.tasbih.x - 6, y: B.dock.y + 2, width: B.tasbih.width + 12, height: B.dock.height - 4 });
place($("monthBox"), B.month);
place($("list"), B.list);

// ——— Browser: its tabs ———
const TABS = [{ in: -1 }, { in: A.first }, ...A.tabs.map((t) => ({ in: t }))].map((x, i) => ({ ...x, out: i ? A.close + 0.02 * (13 - i) : 1e9 }));
TABS.push(...[A.open, A.fresh, A.again].map((t) => ({ in: t, out: 1e9, ours: true })));
for (const x of TABS) {
  x.e = document.createElement("div");
  x.e.className = "tab";
  x.e.dir = rtl ? "rtl" : "ltr";
  x.e.innerHTML = x.ours ? `<img src="../extension/icons/icon-32.png">${W.name}` : `<b></b>${W.tab}`;
  $("bar").append(x.e);
}
for (let i = 0; i < 3; i++) { const d = document.createElement("div"); d.className = "dot"; d.style.left = `${mx(18 + i * 21, 12)}px`; $("bar").append(d); }
let plusX = 0;
function tabs(t) {
  const p = TABS.map((x) => go(t, x.in, 0.22) * (1 - go(t, x.out, 0.25)));
  const w = Math.min(210, 1270 / p.reduce((a, b) => a + b, 0));
  let x = 92;
  const on = TABS.reduce((a, tab, i) => (t >= tab.in && t < tab.out ? i : a), 0);
  TABS.forEach(({ e }, i) => {
    const wide = Math.max(0, p[i] * w - 3);
    Object.assign(e.style, { left: `${mx(x, wide)}px`, width: `${wide}px`, visibility: wide > 3 ? "visible" : "hidden", padding: `0 ${Math.min(12, wide / 5)}px` });
    e.classList.toggle("on", i === on);
    x += p[i] * w;
  });
  plusX = mx(x + 6, 28);
  $("plus").style.left = `${plusX}px`;
}

// ——— Camera: the point of the page held at (960, 470), and how close ———
const WHOLE = [720, 361, Math.log(0.965)];
const cam = (x, y, z) => [x, y, Math.log(z)];
const [ayahX, ayahY] = mid(B.ayahText), dockY = mid(B.dock)[1];
const count = mid(B.list);
const rings = (mid(B.adhkar)[0] + mid(B.tasbih)[0]) / 2;
const sunAt = (t) => clamp((t - A.sunFrom) * 30, 0, 74);
const CAMERA = [
  [0, cam(mx(520), 146, 1.7), 0.1],
  [A.many - 0.25, WHOLE, 1.7],
  [A.ayah - 0.25, cam(ayahX, ayahY + 12, 1.32), 1.2],
  [A.meetAt - 0.15, WHOLE, 0.9],
  [A.verse - 0.35, cam(ayahX, ayahY + 12, 1.42), 0.7],
  [A.dua - 0.3, cam(mid(B.dua)[0], mid(B.dua)[1] - 6, 2), 0.65],
  [A.hadith - 0.3, cam(mid(B.hadith)[0], mid(B.hadith)[1] - 6, 2), 0.7],
  [A.fresh - 0.5, WHOLE, 0.75],
  [A.rewind - 0.1, cam(mx(505), 165, 1.86), 0.9],
  [A.sunFrom + 0.4, cam(mx(935), 165, 1.86), 2],
  [A.monthOpen - 0.45, cam(720, 403, 1.08), 0.95],
  [A.listenAt - 0.2, cam(mx(520), dockY - 12, 2), 0.95],
  [A.voices - 0.05, cam(mx(990), count[1], 2.1), 0.85],
  [A.back, cam(rings, dockY - 12, 2.45), 0.9],
  [A.remindAt + 0.6, WHOLE, 0.01],
];
const VIEW = { x: 0, y: 0, z: 1 };
function camera(t) {
  const [x, y, lz] = path(t, CAMERA);
  const z = Math.exp(lz);
  Object.assign(VIEW, { x, y, z });
  $("world").style.transform = `translate(960px, 470px) scale(${z}) translate(${-x}px, ${-y}px)`;
  const near = clamp((z - 1.13) / 0.2);
  const inside = t > A.open ? near : 0;
  show($("ground"), inside);
  show($("ground2"), inside);
  show($("win"), 1 - inside);
  document.querySelectorAll("#blank i").forEach((e) => (e.style.opacity = 1 - near));
  show($("fade"), inside * (1 - go(t, A.remindAt, 0.4)) * (1 - 0.999 * between(t, A.voices, A.back + 0.1)));
}
const seen = (x, y) => [960 + (x - VIEW.x) * VIEW.z, 470 + (y - VIEW.y) * VIEW.z];

// ——— The page in the browser ———
const reveal = (e, p, [x, y]) => { show(e, p > 0 ? 1 : 0); e.style.clipPath = p < 1 ? `circle(${p * 1700}px at ${x}px ${y}px)` : "none"; };
const grow = (b, dx, dy) => ({ x: b.x - dx, y: b.y - dy, width: b.width + 2 * dx, height: b.height + 2 * dy });
const list4 = (b) => [b.x, b.y, b.width, b.height];
function page(t) {
  const from = [plusX, -30];
  reveal($("main"), go(t, A.open, 1.1, io), from);
  reveal($("fresh0"), go(t, A.fresh, 0.75, io), from);
  reveal($("fresh1"), go(t, A.again, 0.75, io), from);
  // The sun: back to dawn, then over the day.
  const rewound = 1 - go(t, A.rewind, 0.6, io);
  put($("sun"), `sun-${Math.round(t < A.sunFrom ? 62 * rewound : sunAt(t))}.jpg`);
  show($("sun"), t > A.rewind ? 1 : 0);
  // The player and the beads.
  put($("dock"), `playing-${clamp(Math.floor((t - A.play) / 0.28), 0, 8)}.jpg`);
  show($("dock"), t >= A.play ? 1 : 0);
  put($("tap"), `tap-${27 + A.taps.filter((x) => t >= x).length}.jpg`);
  show($("tap"), t > A.back ? 1 : 0);
  // What is being talked about, with the rest of the page paler.
  const verse = list4(grow(B.ayahText, 10, 40)), dua = list4(grow(B.dua, -8, 2)), hadith = list4(grow(B.hadith, -8, 2));
  const adhkar = list4(grow(B.adhkar, 2, 8)), tasbih = list4(grow(B.tasbih, -8, 4)), both = [Math.min(adhkar[0], tasbih[0]), tasbih[1], Math.max(adhkar[0] + adhkar[2], tasbih[0] + tasbih[2]) - Math.min(adhkar[0], tasbih[0]), tasbih[3]];
  const s = t < A.listenAt ? path(t, [[0, verse, 0.1], [A.dua - 0.25, dua, 0.5], [A.hadith - 0.25, hadith, 0.55]]) : path(t, [[0, list4(grow(B.dock, 8, 8)), 0.1], [A.back, both, 0.5], [A.adhkar - 0.2, adhkar, 0.4], [A.tasbih - 0.35, tasbih, 0.4]]);
  place($("spot"), { x: s[0], y: s[1], width: s[2], height: s[3] });
  show($("spot"), between(t, A.verse - 0.15, A.fresh - 0.55) + between(t, A.listenAt + 0.1, A.remindAt + 0.4, 0.5));
  show($("cover"), between(t, A.rewind, A.monthOpen - 0.4, 0.35, 0.4));
  // The month, then the reciters.
  const month = between(t, A.monthOpen + 0.03, A.listenAt - 0.1, 0.45, 0.25), panel = between(t, A.voices, A.back - 0.05, 0.5, 0.35);
  show($("veil"), 0.42 * month + 0.94 * panel);
  show($("under"), 0.94 * panel);
  show($("monthBox"), month);
  $("monthBox").style.transform = `translateY(${(1 - month) * 60}px) scale(${lerp(0.93, 1, month)})`;
  const side = (1 - panel) * (rtl ? -400 : 400), inset = `inset(0 ${mx(1440, 0) ? 0 : 1040}px 0 ${rtl ? 0 : 1040}px)`;
  for (const id of ["voices", "list"]) { show($(id), panel > 0 ? 1 : 0); $(id).style.transform = `translateX(${side}px)`; }
  $("voices").style.clipPath = inset;
  put($("list"), `list-${Math.round(29 * go(t, A.voices + 0.45, A.back - A.voices - 0.7, io))}.jpg`);
  // Light, then dark.
  show($("light"), t > A.remindAt + 0.6 ? 1 : 0);
  reveal($("dark"), go(t, A.dark, 0.9, io), mid(B.theme));
  const night = go(t, A.dark + 0.1, 0.5);
  $("bar").style.filter = night ? `invert(${night}) hue-rotate(180deg) saturate(${1 - 0.7 * night})` : "none";
}
function number(t) {
  const o = between(t, A.voices + 0.35, A.back - 0.05, 0.35, 0.2);
  show($("count"), o);
  const n = Math.round(lerp(1, 26, go(t, A.voices + 0.4, 1.15, (p) => 1 - (1 - p) ** 2)));
  $("count").firstChild.textContent = rtl ? String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : n;
  $("count").lastChild.textContent = W.reciters;
  Object.assign($("count").style, { left: rtl ? "890px" : "30px", top: "230px", transform: `translateY(${(1 - o) * 40}px)` });
}

// ——— At work ———
const LINES = [[0, 380, 34], [80, 960], [122, 1010], [164, 900], [206, 560], [276, 940], [318, 1020], [360, 870], [402, 980], [444, 420], [514, 990], [556, 930], [598, 700]].map(([y, w, h = 18]) => {
  const e = document.createElement("div");
  e.className = "l";
  $("doc").append(e);
  return { e, y: y + 130, w, h };
});
for (let i = 0; i < 6; i++) { const e = document.createElement("div"); e.className = "l"; Object.assign(e.style, { top: `${110 + i * 46}px`, width: `${[130, 150, 110, 140, 120, 90][i]}px`, [rtl ? "right" : "left"]: "40px", background: "#dcd6ca" }); $("doc").append(e); }
$("doc").querySelector(".side").style[rtl ? "right" : "left"] = 0;
$("note").dir = $("when").dir = rtl ? "rtl" : "ltr";
$("note").querySelectorAll("footer span").forEach((e, i) => (e.textContent = [T.another, T.save][i]));
$("when").innerHTML = T.choices.map((x) => `<span>${x}</span>`).join("");
function work(t) {
  show($("world"), t < A.l0 - 0.3 ? 1 : 1 - go(t, A.l0 - 0.3, 0.4));
  const o = between(t, A.remindAt, A.yoursAt + 0.05, 0.5, 0.45);
  show($("work"), o);
  if (!o) return;
  const s = 1 + 0.06 * go(t, A.note - 0.3, 1.2, io);
  $("work").style.transform = `translateY(${(1 - go(t, A.remindAt, 0.6)) * 90}px)`;
  Object.assign($("doc").style, { transform: `scale(${s})`, transformOrigin: "100% 0", filter: `blur(${3 * go(t, A.note - 0.1, 0.6)}px)` });
  const typed = (t - A.remindAt - 0.2) * 5.2 + 3;
  LINES.forEach(({ e, y, w, h }, i) => Object.assign(e.style, { top: `${y}px`, height: `${h}px`, [rtl ? "right" : "left"]: "330px", width: `${w * clamp(typed - i)}px`, background: i ? "#d3cdc0" : "#a89f8e" }));
  const second = t >= A.noteDua - 0.05, x = second ? T.dua : T.ayah, at = second ? A.noteDua - 0.05 : A.note;
  $("note").querySelector("header span").textContent = x.title;
  const p = $("note").querySelector("p");
  p.textContent = x.text;
  p.className = second ? "" : "quran";
  const shown = go(t, at, 0.5, back);
  show($("note"), go(t, at, 0.15));
  Object.assign($("note").style, { right: "90px", top: "110px", transform: `translateX(${(1 - shown) * (second ? 120 : 420)}px)` });
  const choice = A.choices.filter((c) => t >= c).length;
  [...$("when").children].forEach((e, i) => {
    const on = i === choice;
    const q = go(t, A.when + i * 0.07, 0.4, back);
    show(e, go(t, A.when + i * 0.07, 0.2));
    Object.assign(e.style, { transform: `translateY(${(1 - q) * 40}px) scale(${on ? 1 + 0.06 * (1 - go(t, A.choices[choice - 1] ?? 0, 0.35)) : 1})`, background: on ? "#2b5d4a" : "#fffdf8", color: on ? "#f7f2e8" : "#6f675b" });
  });
  Object.assign($("when").style, { right: "90px", top: "520px" });
}

// ——— Three languages ———
const WINDOWS = [["ar", "العربية"], ["en", "English"], ["fr", "Français"]].map(([l, label], i) => {
  const e = document.createElement("figure");
  e.innerHTML = `<i style="left:16px"></i><i style="left:34px"></i><i style="left:52px"></i><img>`;
  put(e.querySelector("img"), `light-${l}.jpg`);
  const s = document.createElement("span");
  s.textContent = label;
  $("fan").append(e, s);
  return { e, s, at: A[`l${i}`] };
});
function fan(t) {
  const o = between(t, A.l0 - 0.35, A.no0 - 0.1, 0.35, 0.3);
  show($("fan"), o);
  // Each comes in at the centre and moves over for the next.
  const X = [[960, 640, 420], [960, 960], [1500]], order = [0, 1, 2];
  if (rtl) { X[0] = [960, 1280, 1500]; X[2] = [420]; }
  const spot = [path(t, [[0, [X[0][0]], 0.1], [A.l1 - 0.15, [X[0][1]], 0.5], [A.l2 - 0.15, [X[0][2]], 0.5]])[0], X[1][0] + (1 - go(t, A.l2 - 0.15, 0.5, io)) * (rtl ? -320 : 320), X[2][0]];
  order.forEach((i) => {
    const { e, s, at } = WINDOWS[i];
    const p = go(t, at - 0.15, 0.55), size = i === 1 ? 0.84 : lerp(0.92, 0.72, go(t, A.l1 - 0.15, 0.7, io));
    show(e, go(t, at - 0.15, 0.18));
    show(s, go(t, at + 0.05, 0.35));
    const y = 400 + (1 - p) * 260;
    Object.assign(e.style, { left: "0", top: "0", zIndex: i === 1 ? 2 : 1, transform: `translate(${spot[i] - 500}px, ${y - 298}px) scale(${size})` });
    Object.assign(s.style, { left: `${spot[i] - 200}px`, top: "705px" });
  });
}
document.querySelectorAll("#big p").forEach((p, i) => { p.textContent = W.no[i]; p.style.top = `${190 + i * 240}px`; p.dir = rtl ? "rtl" : "ltr"; });
function big(t) {
  show($("big"), between(t, A.no0 - 0.3, A.endAt + 0.1, 0.3, 0.3));
  document.querySelectorAll("#big p").forEach((p, i) => {
    const q = go(t, A[`no${i}`] - 0.05, 0.45, back);
    show(p, go(t, A[`no${i}`] - 0.05, 0.15) * (i === 2 ? 1 : 1 - 0.6 * go(t, A.no2, 0.4)));
    p.style.transform = `translateY(${(1 - q) * 70}px) scale(${lerp(0.86, 1, q)})`;
    p.style.color = i === 2 ? "#2b5d4a" : "#1e1c18";
  });
}

// ——— The end ———
$("name").textContent = W.name;
$("add").textContent = W.add;
$("add").dir = $("where").dir = rtl ? "rtl" : "ltr";
$("where").innerHTML = `${W.where} &nbsp;·&nbsp; <span dir="ltr">rahiquna.com</span>`;
function end(t) {
  show($("end"), go(t, A.endAt, 0.3));
  const at = scenes.end.words[0][0];
  const draw = go(t, A.endAt + 0.05, 0.9, io), fall = go(t, at, 0.5, back);
  const [star, drop] = $("mark").children;
  star.style.strokeDashoffset = 1 - draw;
  $("mark").style.transform = `rotate(${(1 - go(t, A.endAt, 1.3)) * -45}deg)`;
  show(drop, go(t, at, 0.12));
  drop.style.transform = `translateY(${(1 - fall) * -16}px)`;
  show($("name"), go(t, at + 0.02, 0.3));
  $("name").style.transform = `translateY(${(1 - go(t, at + 0.02, 0.6)) * 40}px)`;
  const b = go(t, A.add - 0.05, 0.45, back), press = Math.sin(Math.PI * clamp((t - A.press + 0.06) / 0.24));
  show($("add"), go(t, A.add - 0.05, 0.15));
  $("add").style.transform = `translateX(-50%) scale(${lerp(0.7, 1, b) - 0.06 * press})`;
  show($("where"), go(t, A.press + 0.1, 0.5));
}

// ——— The pointer: where it goes on the page, and where it presses ———
const P = (b) => mid(b);
const plusAt = () => [plusX + 14, -62];
function pointer(t) {
  const c = $("cursor"), r = $("ring");
  const from = [mx(900), 330];
  let at = null, o = 0;
  if (t < A.meetAt) { const near = go(t, 0.35, A.first - 0.45, io), again = go(t, A.close + 0.1, A.open - A.close - 0.15, io), away = between(t, A.first + 0.4, A.close + 0.2, 0.8, 0.01); const q = plusAt(); const still = t < A.many ? q : [plusX + 14, -62]; at = [lerp(from[0], still[0], near), lerp(from[1], still[1], near)]; at = [lerp(at[0], mx(860), away * (1 - again)), lerp(at[1], 200, away * (1 - again))]; o = go(t, 0.1, 0.3) * (1 - go(t, A.open + 0.25, 0.3)); }
  else if (t < A.prayerAt) { const p = go(t, A.fresh - 0.55, 0.5, io), q = plusAt(); at = [lerp(from[0], q[0], p), lerp(from[1], q[1], p)]; o = between(t, A.fresh - 0.5, A.again + 0.3, 0.2); }
  else if (t < A.listenAt - 0.1) { const p = go(t, A.monthOpen - 0.8, 0.7, io), q = P(B.monthOpen); at = [lerp(mx(1000), q[0], p), lerp(300, q[1], p)]; o = between(t, A.monthOpen - 0.8, A.monthOpen + 0.3, 0.2); }
  else if (t < A.back) { const p = go(t, A.play - 0.6, 0.55, io), n = go(t, A.voices - 0.75, 0.6, io), a = P(B.play), b = P(B.reciter); at = [lerp(lerp(mx(500), a[0], p), b[0], n), lerp(lerp(600, a[1], p), b[1] + 2, n)]; o = between(t, A.play - 0.6, A.voices + 0.1, 0.2, 0.2); }
  else if (t < A.remindAt + 0.5) { const p = go(t, A.tasbih - 0.5, 0.45, io), a = P(B.adhkar), b = P(B.tap); at = [lerp(a[0], b[0] + 8, p), lerp(a[1] + 60, b[1] + 8, p)]; o = between(t, A.tasbih - 0.5, A.remindAt, 0.25); }
  else if (t < A.endAt) { const p = go(t, A.dark - 0.75, 0.65, io), a = P(B.theme); at = [lerp(mx(900), a[0], p), lerp(400, a[1], p)]; o = between(t, A.yoursAt + 0.35, A.dark + 0.4, 0.25); }
  const clicks = [A.first, A.open, A.fresh, A.again, A.monthOpen, A.play, A.voices - 0.05, ...A.taps, A.dark, A.press];
  const last = clicks.filter((x) => t >= x - 0.06).at(-1) ?? -9;
  let [x, y] = at ? seen(...at) : [0, 0];
  if (t >= A.endAt) { const p = go(t, A.press - 0.8, 0.7, io); [x, y] = [lerp(1500, 1090, p), lerp(1000, 748, p)]; o = between(t, A.press - 0.8, A.press + 0.9, 0.25, 0.4); }
  const down = Math.sin(Math.PI * clamp((t - last + 0.06) / 0.18));
  show(c, o);
  c.style.transform = `translate(${x - 8}px, ${y - 5}px) scale(${1.25 - 0.2 * down})`;
  const w = clamp((t - last) / 0.4);
  show(r, t >= last && w < 1 ? 0.55 * (1 - w) * o : 0);
  r.style.transform = `translate(${x - 60}px, ${y - 60}px) scale(${0.25 + 0.75 * out(w)})`;
}

// ——— The words ———
$("caption").dir = rtl ? "rtl" : "ltr";
let current;
function caption(t) {
  const c = captions.find((x) => t >= x.from - 0.1 && t < x.to && x.scene !== "end" && !(x.scene === "yours" && x.from > A.no0 - 0.3));
  if (c !== current) {
    current = c;
    $("caption").replaceChildren(...(c?.words ?? []).flatMap(([w], i) => { const s = document.createElement("span"); s.textContent = w; return i ? [" ", s] : [s]; }));
  }
  if (!c) return show($("caption"), 0);
  show($("caption"), 1 - go(t, c.to - 0.15, 0.15));
  $("caption").querySelectorAll("span").forEach((s, i) => { const p = go(t, c.words[i][1] - 0.1, 0.25); s.style.opacity = p; s.style.transform = `translateY(${(1 - p) * 16}px)`; });
  // Beside the panel while it is open, light on dark.
  const p = between(t, A.voices, A.back - 0.05, 0.5, 0.35);
  $("caption").style.transform = `translateX(${(rtl ? 430 : -430) * p}px)`;
  $("caption").style.color = p > 0.35 ? "#f7f2e8" : "#1e1c18";
}

window.render = async (t) => {
  tabs(t); camera(t); page(t); number(t); work(t); fan(t); big(t); end(t); pointer(t); caption(t);
  const list = [...pending];
  pending.clear();
  await Promise.all(list.map((img) => img.decode()));
};
window.ready = (async () => { await Promise.all([document.fonts.ready, ...["400 20px Plex", "600 20px Plex", "20px Amiri", "20px AmiriQuran"].map((f) => document.fonts.load(f, "aبي"))]); await window.render(0); })();
