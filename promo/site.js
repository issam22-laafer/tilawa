/* global FILM -- the timeline, the photographs' boxes and addresses, put there by make.mjs */
const { cut, lang, chapters, captions, A, beats, boxes, urls, seqs } = FILM;
const $ = (id) => document.getElementById(id);
const DIR = `build/${cut}-${lang}/`;
/** What the series is about, and which of it this film shows. */
const PARTS = ["القرآن", "الاستماع", "الأحاديث", "مواقيت الصلاة", "الأذكار", "مكتبتي"];
const FILMS = { quran: { part: 0, about: "قسم القرآن الكريم", big: [["بلا حساب", "noaccount"], ["بلا إعلانات", "noads"]], keys: [["Space", 330], ["←", 128], ["→", 128], ["?", 128]], press: [[1500, 1130], [1000, 810]], from: [700, 760] }, reel: { part: 0, about: "قسم القرآن الكريم", big: [["مجّاني", "free"], ["بلا حساب", "noaccount"], ["بلا إعلانات", "noads"]], keys: [], press: [[900, 640], [1500, 1150]], from: [300, 1450] } };
FILMS["reel-listen"] = { ...FILMS.reel, part: 1, about: "قسم الاستماع" };
FILMS["reel-new"] = { ...FILMS.reel, about: "التسميع بصوتك، ومتابعة العادات" };
const ME = FILMS[cut], upright = cut.startsWith("reel");
/** The frame: its size, the point the camera holds to, the page's size and closeness when all of it is seen, and what of the frame a page close by fills. */
const G = upright ? { W: 1080, H: 1920, X: 540, Y: 1030, w: 1080, h: 1160, whole: 0.93, middle: 536, top: 470, foot: 1610 } : { W: 1920, H: 1080, X: 960, Y: 470, w: 1440, h: 810, whole: 0.965, middle: 361, top: 60, foot: 900 };
document.body.className = upright ? "reel" : cut;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const io = (p) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);
const out = (p) => 1 - (1 - p) ** 4;
const back = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
const go = (t, at, d, ease = out) => ease(clamp((t - at) / d));
const between = (t, a, b, din = 0.3, dout = 0.3) => go(t, a, din) * (1 - go(t, b, dout));
/** Values moving from stop to stop: [when, values, how long]. */
const path = (t, stops) => stops.reduce((v, [at, to, d]) => (t < at ? v : v.map((x, i) => lerp(x, to[i], go(t, at, d, io)))), stops[0][1]);
const show = (e, o) => { e.style.opacity = o; e.style.visibility = o > 0.002 ? "visible" : "hidden"; };
const mid = (b) => [b.x + b.width / 2, b.y + b.height / 2];
const make = (parent, tag, text = "", cls = "") => { const e = document.createElement(tag); e.textContent = text; e.className = cls; parent.append(e); return e; };

const pending = new Set(), files = new WeakMap();
function put(img, file) {
  if (files.get(img) === file) return;
  files.set(img, file);
  img.src = file;
  pending.add(img);
}

// ——— Which part is on screen: each one from its beat to the next part ———
const STAGES = beats.filter((b) => b.stage).map((b, i, all) => ({ ...b, end: all[i + 1]?.t ?? 1e9 }));
const FACES = { page: "stagePage", intro: "intro", title: "title", big: "big", end: "end" };
const stageAt = (t) => STAGES.findLast((s) => t >= s.t) ?? STAGES[0];
function stages(t) {
  const now = stageAt(t), i = STAGES.indexOf(now), was = STAGES[i - 1], p = i ? go(t, now.t, 0.35) : 1;
  for (const [name, id] of Object.entries(FACES)) {
    const e = $(id), on = name === now.stage, under = p < 1 && was?.stage === name;
    show(e, on ? (under ? 1 : p) : under ? 1 : 0);
    e.style.zIndex = on ? 2 : 1;
  }
  return now;
}
/** The beats of the page that have what is asked, each with the start of its own stretch. */
const ofPage = (...keys) => {
  let on;
  return beats.flatMap((b) => { if (b.stage) on = b; return on?.stage === "page" && keys.some((k) => k in b) ? [{ ...b, begins: on.t, first: b === on }] : []; });
};

// ——— The page ———
for (let i = 0; i < 3; i++) make($("bar"), "div", "", "dot").style.left = `${G.w - 30 - i * 21}px`;
Object.assign(document.querySelector(".tab").style, { left: `${G.w - 302}px`, width: "210px" });
const box = (k) => { if (!boxes[k]) throw new Error(`No box ${k}`); return boxes[k]; };
const SHOTS = ofPage("shot", "seq"), CAMS = ofPage("cam"), SPOTS = ofPage("spot");
/** The point held at (X, Y) and how close. Never beyond the page's sides, nor far above its bar or below its foot. */
function camOf(cam) {
  if (cam === "whole") return [G.w / 2, G.middle, Math.log(G.whole)];
  const [x, y, z] = cam.length === 3 ? cam : [...mid(box(cam[0])), cam[1]], half = G.W / 2 / z;
  // An upright frame is filled from under its words to its foot.
  if (upright) return [clamp(x, half - 20, G.w + 20 - half), clamp(y, (G.Y - G.top) / z - 70, G.h - (G.foot - 40 - G.Y) / z), Math.log(z)];
  return [clamp(x, half - 20, G.w + 20 - half), Math.max(Math.min(y, Math.max(G.h - 430 / z, y - 270 / z)), 470 / z - 60), Math.log(z)];
}
const CAMERA = CAMS.map((b) => [b.first ? b.begins - 0.3 : b.t - 0.12, camOf(b.cam), b.first ? 0.01 : (b.slow ?? 0.8)]);
const VIEW = { x: 0, y: 0, z: 1 };
const inFrame = (x, y) => [G.X + (x - VIEW.x) * VIEW.z, G.Y + (y - VIEW.y) * VIEW.z];
/** The photograph of a beat at a moment: itself, or the one its sequence has come to. */
function pictureOf(b, t) {
  if (b.shot) return b.shot;
  const { n, at } = seqs[b.seq], since = Math.max(0, t - b.t);
  const i = at ? at.findLastIndex((x) => x <= (b.start ?? 0) + since) : Math.round((n - 1) * clamp(since / b.over));
  return `${b.seq}-${clamp(i, 0, n - 1)}`;
}
/** The rectangle to look at, and how much the rest is paler. */
function spotAt(t) {
  const i = SPOTS.findLastIndex((b) => t >= b.t - 0.1);
  // A spot belongs to its own stretch: the next chapter starts clear.
  if (i < 0 || SPOTS[i].begins !== stageAt(t).t) return [undefined, 0];
  const now = SPOTS[i], was = SPOTS[i - 1]?.begins === now.begins ? SPOTS[i - 1] : undefined, p = go(t, now.t - 0.1, 0.4, io);
  const around = (k) => { const b = box(k); const d = b.height > 300 || k[0] === "@" ? 0 : 8; return [b.x - d, b.y - 0.75 * d, b.width + 2 * d, b.height + 1.5 * d]; };
  if (now.spot && was?.spot) return [around(was.spot).map((v, k) => lerp(v, around(now.spot)[k], p)), 1];
  if (now.spot) return [around(now.spot), p];
  return was?.spot ? [around(was.spot), 1 - p] : [undefined, 0];
}
function page(t) {
  const [x, y, lz] = path(t, CAMERA), z = Math.exp(lz), near = upright ? clamp((z - 0.94) / 0.05) : clamp((z - 1.13) / 0.2);
  Object.assign(VIEW, { x, y, z });
  $("world").style.transform = `translate(${G.X}px, ${G.Y}px) scale(${z}) translate(${-x}px, ${-y}px)`;
  for (const id of ["ground", "ground2"]) show($(id), near);
  show($("win"), 1 - near);
  show($("fade"), near);
  // The photograph, over the one before it.
  const i = Math.max(0, SHOTS.findLastIndex((b) => t >= b.t)), now = SHOTS[i], was = now.first ? now : (SHOTS[i - 1] ?? now), file = pictureOf(now, t);
  put($("shot"), `${DIR}${file}.jpg`);
  put($("before"), `${DIR}${pictureOf(was, now.t)}.jpg`);
  show($("shot"), now.first ? 1 : go(t, now.t, now.soft ? 0.4 : 0.16));
  $("address").lastChild.textContent = `rahiquna.com${urls[now.shot ?? now.seq].replace(/\/$/, "")}`;
  const [b, dim] = spotAt(t);
  if (b) Object.assign($("spot").style, { left: `${b[0]}px`, top: `${b[1]}px`, width: `${b[2]}px`, height: `${b[3]}px`, borderRadius: `${Math.min(18, b[3] / 2)}px` });
  show($("spot"), dim);
}

// ——— The keyboard ———
const KEYS = ME.keys.map(([label, width], i, all) => {
  const e = make($("keys"), "div", label, "key"), total = all.reduce((n, k) => n + k[1] + 26, -26), before = all.slice(0, i).reduce((n, k) => n + k[1] + 26, 0);
  Object.assign(e.style, { width: `${width}px`, left: `${G.X - total / 2 + before}px`, top: "790px", zIndex: 6 });
  return e;
});
function keys(t) {
  const on = beats.findLast((b) => "keys" in b && t >= b.t), p = !on ? 0 : on.keys ? go(t, on.t, 0.4, back) : 1 - go(t, on.t, 0.3);
  KEYS.forEach((e, i) => {
    const down = beats.filter((b) => b.press === i).reduce((m, b) => Math.max(m, between(t, b.t - 0.06, b.t + 0.25, 0.1, 0.2)), 0);
    show(e, clamp(p));
    Object.assign(e.style, { transform: `translateY(${(1 - p) * 60 + down * 8}px)`, borderBottomWidth: `${12 - 8 * down}px`, background: down > 0.5 ? "#2b5d4a" : "#fffdf8", color: down > 0.5 ? "#f7f2e8" : "#1e1c18" });
  });
}

// ——— The name, the titles, the promises, the end ———
const STAR = "57.46,32 50,39.46 50,50 39.46,50 32,57.46 24.54,50 14,50 14,39.46 6.54,32 14,24.54 14,14 24.54,14 32,6.54 39.46,14 50,14 50,24.54";
const MARKS = [...document.querySelectorAll("svg.logo")].map((svg) => {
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
const rise = (e, t, at, by = 40) => { show(e, go(t, at, 0.3)); e.style.transform = `translateY(${(1 - go(t, at, 0.6)) * by}px)`; };
const CHIPS = PARTS.map((x) => make($("parts"), "span", x));
function intro(t) {
  mark(MARKS[0], t, -0.25, A.brand);
  rise($("intro").querySelector(".brand"), t, A.brand);
  CHIPS.forEach((e, i) => {
    const p = go(t, A.series + i * 0.2, 0.5, back), on = go(t, A.first - 0.05, 0.35), me = i === ME.part;
    show(e, go(t, A.series + i * 0.2, 0.2) * (me ? 1 : 1 - 0.55 * on));
    e.style.transform = `translateY(${(1 - p) * 40}px) scale(${me ? 1 + 0.12 * go(t, A.first - 0.05, 0.4, back) : 1})`;
    if (me) Object.assign(e.style, { background: `rgba(43, 93, 74, ${on})`, borderColor: on > 0.5 ? "#2b5d4a" : "#cfc7b7", color: on > 0.5 ? "#f7f2e8" : "#1e1c18" });
  });
}
const TITLES = chapters.filter((c) => c.title);
$("steps").innerHTML = TITLES.map(() => "<b></b>").join("");
function titles(t) {
  const c = TITLES.findLast((x) => t >= x.at), h = $("title").querySelector("h1"), p = go(t, c.at + 0.05, 0.6);
  h.textContent = c.title;
  h.style.transform = `translateY(${(1 - p) * 60}px)`;
  [...$("steps").children].forEach((b, i) => b.style.setProperty("--p", `${100 * (i < TITLES.indexOf(c) ? 1 : i > TITLES.indexOf(c) ? 0 : go(t, c.at + 0.2, 0.7, io))}%`));
}
const BIG = ME.big.map(([text, on], i) => { const e = make($("big"), "p", text); e.dir = "rtl"; e.style.top = `${(upright ? 610 : 330) + i * 230}px`; return { e, at: A[on] - 0.05 }; });
function promises(t) {
  BIG.forEach(({ e, at }) => { const q = go(t, at, 0.45, back); show(e, go(t, at, 0.15)); e.style.transform = `translateY(${(1 - q) * 70}px) scale(${lerp(0.86, 1, q)})`; });
}
$("end").querySelector("h2").textContent = ME.about;
$("add").textContent = "www.rahiquna.com";
$("where").textContent = "مجّانًا، بلا حساب، وبلا إعلانات";
const PRESS = A.today + 0.15;
function end(t) {
  mark(MARKS[1], t, STAGES.at(-1).t + 0.05, A.name2);
  rise($("end").querySelector(".brand"), t, A.name2);
  rise($("end").querySelector("h2"), t, STAGES.at(-1).t + 0.35);
  const press = Math.sin(Math.PI * clamp((t - PRESS + 0.06) / 0.24)), at = A.go + 0.05;
  show($("add"), go(t, at, 0.15));
  $("add").style.transform = `translateX(-50%) scale(${lerp(0.7, 1, go(t, at, 0.45, back)) - 0.06 * press})`;
  show($("where"), go(t, PRESS + 0.1, 0.5));
}

// ——— The pointer: from one thing to press to the next ———
const CLICKS = ofPage("click", "point").map((b) => ({ t: b.t, on: b.click ?? b.point, press: !!b.click, begins: b.begins }));
function pointer(t) {
  const now = stageAt(t), e = $("cursor"), r = $("ring");
  let x = 0, y = 0, o = 0, last = -9;
  if (now.stage === "end") {
    const p = go(t, PRESS - 0.8, 0.7, io);
    [x, y, o, last] = [lerp(...ME.press[0], p), lerp(...ME.press[1], p), between(t, PRESS - 0.8, PRESS + 0.9, 0.25, 0.4), PRESS];
  } else if (now.stage === "page") {
    const mine = CLICKS.filter((c) => c.begins === now.t), next = mine.find((c) => c.t > t), was = mine.findLast((c) => c.t <= t);
    if (was || next) {
      // It leaves in time to be there, sooner when the next press follows closely.
      const lead = next ? Math.min(0.6, was ? Math.max(0.12, next.t - was.t - 0.08) : 0.6) : 0, p = next ? go(t, next.t - lead - 0.04, lead, io) : 0;
      const a = was ? inFrame(...mid(box(was.on))) : ME.from, b = next ? inFrame(...mid(box(next.on))) : a;
      [x, y] = [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
      o = Math.max(was ? 1 - go(t, was.t + 0.5, 0.3) : 0, next ? go(t, next.t - 0.75, 0.25) : 0) * (1 - go(t, now.end - 0.1, 0.1));
      last = mine.findLast((c) => c.press && t >= c.t - 0.06)?.t ?? -9;
    }
  }
  const down = Math.sin(Math.PI * clamp((t - last + 0.06) / 0.18)), w = clamp((t - last) / 0.4);
  show(e, o);
  e.style.zIndex = r.style.zIndex = 9;
  e.style.transform = `translate(${x - 4}px, ${y - 1}px) scale(${(upright ? 1.6 : 1.25) - 0.2 * down})`;
  show(r, t >= last && w < 1 ? 0.55 * (1 - w) * o : 0);
  r.style.transform = `translate(${x - 60}px, ${y - 60}px) scale(${0.25 + 0.75 * out(w)})`;
}

// ——— The words ———
$("caption").style.zIndex = 8;
let current;
/** Upright, a line that is too long is broken after its comma, when both halves then fit. */
const lines = (text) => { const i = text.indexOf("، "), halves = [text.slice(0, i + 1), text.slice(i + 2)]; return upright && i > 0 && text.length > 30 && halves.every((x) => x.length < 34) ? halves.join("\n") : text; };
function caption(t, now) {
  // A title, a promise and the end are their own words, large.
  const c = now.stage === "page" || now.stage === "intro" ? captions.find((x, i) => (t >= x.from - 0.1 || (upright && !i)) && t < x.to) : undefined;
  if (c !== current) { current = c; $("caption").textContent = lines(c?.text ?? ""); }
  show($("caption"), c ? (upright && c === captions[0] ? 1 : go(t, c.from - 0.1, 0.18)) * (1 - go(t, c.to - 0.12, 0.12)) : 0);
}

window.render = async (t) => {
  const now = stages(t), on = (id) => $(id).style.visibility === "visible";
  if (on("stagePage")) page(t);
  if (on("intro")) intro(t);
  if (on("title")) titles(t);
  if (on("big")) promises(t);
  if (on("end")) end(t);
  keys(t);
  pointer(t);
  caption(t, now);
  const list = [...pending];
  pending.clear();
  await Promise.all(list.map((img) => img.decode().catch(() => { throw new Error(`No picture ${img.src}`); })));
};
window.ready = (async () => {
  // Everything named is there, before anything is drawn.
  const missing = [...new Set(beats.flatMap((b) => [b.click, b.point, b.spot, ...(Array.isArray(b.cam) && b.cam.length === 2 ? [b.cam[0]] : [])]).filter((k) => k && !boxes[k]))];
  if (missing.length) throw new Error(`No boxes: ${missing.join(", ")}`);
  const unseen = beats.filter((b) => (b.shot && !urls[b.shot]) || (b.seq && !seqs[b.seq])).map((b) => b.shot ?? b.seq);
  if (unseen.length) throw new Error(`No pictures: ${unseen.join(", ")}`);
  await Promise.all([document.fonts.ready, ...["400 20px Plex", "600 20px Plex", "20px Amiri"].map((f) => document.fonts.load(f, "aبي"))]);
  await window.render(0);
})();
