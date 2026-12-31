import { cityName, dayInZone, timesOn } from "./prayer.js";
import { ayahUrl, reciterName, reciterOf } from "./reciters.js";
import "./select.js";
import { placeShortcuts, showShortcuts } from "./shortcuts.js";
import { kindOf, weatherOf } from "./weather.js";
import { LOOK, WALLPAPERS, fadeOf, isDark, tonesOf, wearColors } from "./look.js";
import { SITE, adhkarOf, ayahNumber, choose, digits, getSettings, labelOf, lastPrayer, nextPrayer, offerUpdate, pageOf, pools, reference, saveSettings, setLanguage, sinceOf, surahs, t, todayCounts, todayNote, toggleSaved } from "./core.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
/** The site's tasbih: the first three follow one another, as after the prayer. */
const PHRASES = [["سبحان الله", 33], ["الحمد لله", 33], ["الله أكبر", 34], ["لا إله إلا الله", 100], ["أستغفر الله", 100], ["اللهم صلِّ على محمد ﷺ", 100]];
const PASSAGES = ["ayah", "dua", "hadith"];

const get = async (key, otherwise) => (await chrome.storage.local.get(key))[key] ?? otherwise;
const set = (values) => chrome.storage.local.set(values);
const add = (parent, tag, props) => Object.assign(parent.appendChild(document.createElement(tag)), props);
const name = (el, words) => Object.assign(el, { ariaLabel: words, title: words });

// The largest file: asked for first, read while the settings come.
const reading = pools();
let settings = await getSettings();
const off = () => {
  localStorage.setItem("newtab", "off");
  globalThis.leave(); // newtab-off.js
};
if (!settings.newtab) off();
let lang = await setLanguage(settings);
const chapters = await surahs();
const from = await reading;
const shown = {};

// ——— The ayah, the dua and the hadith ———

async function draw(kind) {
  const pool = { ayah: from.ayah, dua: [...from.quranDua, ...from.sunnahDua], hadith: from.hadith }[kind];
  const seen = await get("seen", []);
  shown[kind] = choose(pool, seen);
  await set({ seen: [shown[kind].id, ...seen.filter((id) => id !== shown[kind].id)].slice(0, 200) });
}

/** An ayah ends with its number, as in the mushaf. */
function showText(parent, x) {
  const p = add(parent, "p", { lang: "ar", dir: "rtl", className: x.surah ? "quran" : "dhikr", textContent: x.hadith ? digits(x.text) : x.text });
  if (x.surah) add(p, "span", { className: "number", textContent: `\u00a0﴿${ayahNumber(x.a)}﴾` });
  if (lang !== "ar" && x[lang]) add(parent, "p", { className: "meaning", textContent: x[lang] });
}

async function showPassage(kind) {
  const x = shown[kind];
  const box = $(kind);
  const saved = (await get("saved", [])).includes(x.id);
  // "again", "save"…: the button in use keeps the focus, or the first one when it is gone.
  const used = box.contains(document.activeElement) && document.activeElement.dataset.does;
  box.replaceChildren();
  const main = kind === "ayah";
  const words = add(box, "div", { className: "words" });
  // There is room for one language, and for the hadith without its chain: the reader shows it whole.
  if (x.hadith) add(words, "p", lang === "ar" ? { className: "dhikr", textContent: digits(x.matn) } : { className: "meaning", textContent: x[lang] });
  else showText(words, x);
  const foot = add(box, "div", { className: "foot" });
  const button = (does, icon, label, onclick) => {
    const b = name(add(foot, "button", { type: "button", className: icon, onclick }), label);
    b.dataset.does = does;
    return b;
  };
  const listen = () => x.surah && (button("play", main ? "round play" : "icon play", t("listen"), () => (playing(x.id) ? audio.pause() : play({ id: x.id, x }))).dataset.plays = x.id);
  if (main) listen();
  else add(foot, "h2", { textContent: labelOf(x) });
  add(foot, "a", { className: "ref", href: pageOf(x), textContent: reference(x), title: t("open") });
  add(foot, "button", { type: "button", className: "text", textContent: t("readFull"), onclick: () => openReader(x) }).dataset.does = "more";
  if (!main) listen();
  button("again", "icon again", t("another"), async () => {
    await draw(kind);
    await showPassage(kind);
  });
  button("save", `icon ${saved ? "saved" : "save"}`, t(saved ? "savedState" : "save"), () => toggleSaved(x.id)).ariaPressed = String(saved);
  if (main) button("copy", "icon copy", t("copy"), copy(x));
  fit(box);
  if (used) (box.querySelector(`[data-does="${used}"]`) ?? foot.querySelector("button")).focus();
  showPlaying();
}

const copy = (x) => async (e) => {
  const b = e.currentTarget;
  await navigator.clipboard.writeText([x.surah ? `﴿ ${x.text} ﴾` : x.text, lang !== "ar" && x[lang], reference(x)].filter(Boolean).join("\n"));
  b.classList.replace("copy", "done");
  setTimeout(() => b.classList.replace("done", "copy"), 1500);
};

/** The text as large as its place allows; when even the smallest size is too long, its beginning. */
function fit(box) {
  const words = box.querySelector(".words");
  if (!words) return;
  const p = words.firstElementChild;
  const fits = () => p.offsetHeight <= words.clientHeight;
  p.classList.remove("cut");
  const [largest, smallest] = box.id === "ayah" ? [46, 22] : [25, 16];
  for (let size = largest; size >= smallest; size--) {
    p.style.setProperty("--fit", `${size}px`);
    if (fits()) break;
  }
  const cut = !fits();
  p.classList.toggle("cut", cut);
  if (cut) p.style.webkitLineClamp = Math.max(1, Math.floor(words.clientHeight / Number.parseFloat(getComputedStyle(p).lineHeight)));
  box.querySelector("[data-does=more]").hidden = !cut && box.id !== "hadith";
}
const fitAll = () => PASSAGES.forEach((kind) => fit($(kind)));
document.fonts.addEventListener("loadingdone", () => {
  placeShortcuts();
  fitAll();
});
/** The page's width when the sky was drawn. */
let width;
function arrange() {
  placeShortcuts();
  placeSky(Date.now());
  fitAll();
}
addEventListener("resize", arrange);
// A scrollbar that comes or goes makes the page narrower or wider without a "resize".
const rearrange = () => width && root.clientWidth !== width && arrange();
new ResizeObserver(rearrange).observe(document.body);

function openReader(x) {
  $("full").replaceChildren();
  add($("full"), "h2", { textContent: labelOf(x) });
  showText($("full"), x);
  const foot = add($("full"), "div", { className: "foot" });
  add(foot, "a", { className: "ref", href: pageOf(x), textContent: reference(x), title: t("open") });
  name(add(foot, "button", { type: "button", className: "icon copy", onclick: copy(x) }), t("copy"));
  $("reader").showModal();
}

// ——— Time and prayers ———

const has = (part) => settings.parts.includes(part);
/** What tick() draws a little after the rest. */
let late;
const tag = () => ({ ar: "ar-MA", en: "en-GB", fr: "fr" })[lang];
function tick() {
  const now = new Date();
  const clock = digits(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(now));
  if ($("clock").textContent === clock) return;
  $("clock").textContent = clock;
  const day = new Intl.DateTimeFormat(tag(), { weekday: "long", day: "numeric", month: "long" }).format(now);
  const hijri = new Intl.DateTimeFormat(`${tag()}-u-ca-islamic-umalqura`, { day: "numeric", month: "long", year: "numeric" }).format(now.getTime() + settings.hijri * 86_400_000);
  $("date").textContent = `${digits(day)} · ${digits(hijri)}${has("prayer") ? " ·" : ""}`;
  const note = todayNote(now, settings.hijri);
  $("today").hidden = !note;
  if (note) Object.assign($("today"), { textContent: t(note), href: note === "noteKahf" ? `${SITE}/surah/18` : "" });
  if (note && note !== "noteKahf") $("today").removeAttribute("href");
  $("search").hidden = !settings.search;
  placeSky(now.getTime());
  late = Promise.all([showAdhkar(), showWeather()]);
}

/** With the scrollbar held, if there is one: for a moment the page is shorter, and would be drawn too wide without it. */
function placeSky(now) {
  if (innerWidth > root.clientWidth) root.style.overflowY = "scroll";
  showPrayer(now);
  makeRoom();
  root.style.overflowY = "";
}

/** The sky, taller when what stands under the clock (a note, the search box) needs it. */
function makeRoom() {
  const now = $("now");
  const more = Math.max(0, now.offsetTop + now.offsetHeight + 10 - $("sky").clientHeight);
  if (more) $("sky").style.setProperty("--more", `${more}px`);
}

function showPrayer(now) {
  width = root.clientWidth;
  // Drawn at its own height, before makeRoom().
  $("sky").style.removeProperty("--more");
  const on = has("prayer") && !!settings.place;
  $("sky").classList.toggle("bare", !on);
  $("city").hidden = !has("prayer");
  $("city").textContent = settings.place ? cityName(settings.place, lang) : t("chooseCity");
  $("city").title = settings.place ? t("changeCity") : "";
  $("next").hidden = $("month-open").hidden = !on;
  $("prayers").replaceChildren();
  if (!on) return $("clock").removeAttribute("style");
  const next = nextPrayer(settings, now);
  const left = Math.max(1, Math.ceil((next.at - now) / 60_000));
  $("next-in").textContent = `${t(next.name)} ${left < 60 ? t("inMinutes", digits(left)) : t("inHours", digits(Math.floor(left / 60)), digits(left % 60))}`;
  $("since").textContent = `· ${sinceOf(lastPrayer(settings, now), now)}`;
  // After Isha the next prayer is tomorrow's Fajr: the sky is tomorrow's.
  const today = timesOn(settings, now);
  drawSky(today.some((p) => p.at === next.at) ? today : timesOn(settings, now, 1), next, now);
}

/** The sun's height over the day, noon (Dhuhr) in the middle, the horizon where it is at sunrise. */
function drawSky(day, next, now) {
  const { clientWidth: width, clientHeight: height } = $("sky");
  const HOUR = 3_600_000;
  const when = (name) => day.find((p) => p.name === name)?.at;
  const noon = when("Dhuhr");
  const rise = Math.cos(((noon - (when("Sunrise") ?? noon - 6 * HOUR)) / (24 * HOUR)) * 2 * Math.PI);
  const sun = (at) => Math.cos(((at - noon) / (24 * HOUR)) * 2 * Math.PI) - rise;
  const reach = Math.min(12 * HOUR, Math.max(...day.map((p) => Math.abs(p.at - noon))) + HOUR / 2);
  const x = (at) => width / 2 + (root.dir === "rtl" ? -1 : 1) * ((at - noon) / reach) * (width / 2 - 70);
  // Room for the names above the top and below the lowest prayer.
  const top = 72;
  const unit = (height - 62 - top) / (sun(noon) - Math.min(...day.map((p) => sun(p.at))));
  const horizon = top + sun(noon) * unit;
  const y = (at) => horizon - sun(at) * unit;
  const line = (from, to) => {
    let d = "";
    for (let i = 0; i <= 120; i++) {
      const at = from + ((to - from) * i) / 120;
      d += `${d ? "L" : "M"}${x(at).toFixed(1)} ${y(at).toFixed(1)}`;
    }
    return d;
  };
  const put = (el, values) => Object.entries(values).forEach(([k, v]) => el.setAttribute(k, v));
  const up = Math.abs(now - noon) < reach;
  put($("horizon"), { x1: 44, x2: width - 44, y1: horizon, y2: horizon });
  put($("path"), { d: line(noon - reach, noon + reach) });
  put($("gone"), { d: up ? line(noon - reach, now) : "" });
  put($("sun"), { transform: `translate(${x(now)} ${y(now)})`, visibility: up ? "inherit" : "hidden" });
  $("dots").replaceChildren();
  for (const p of day) {
    const state = p.at === next.at ? "next" : p.at < now ? "past" : "";
    const dot = $("dots").appendChild(document.createElementNS("http://www.w3.org/2000/svg", "circle"));
    put(dot, { cx: x(p.at), cy: y(p.at), r: state === "next" ? 6 : 4.5, class: state });
    // Above the path on its outer side; Fajr and Isha, below the horizon, on its inner side.
    const li = add($("prayers"), "li", { className: `${state} ${sun(p.at) < -0.02 ? "below" : ""}` });
    const aside = p.name === "Dhuhr" ? 0 : (sun(p.at) < -0.02 ? -30 : 26) * Math.sign(x(p.at) - width / 2);
    li.style.left = `${x(p.at) + aside}px`;
    li.style.top = `${y(p.at)}px`;
    add(li, "span", { textContent: t(p.name) });
    add(li, "time", { textContent: digits(p.clock) });
  }
  $("clock").style.top = `${(top + horizon) / 2 + 6}px`;
  $("clock").style.fontSize = `${Math.max(30, Math.min(56, (horizon - top) * 0.52))}px`;
  $("now").style.top = `${horizon + 12}px`;
}

// ——— The whole month ———

/** The month shown, counted from this one. */
let month = 0;
function showMonth() {
  const { place } = settings;
  const today = dayInZone(place.tz);
  const first = Date.UTC(today.y, today.m - 1 + month, 1);
  const [year, index] = [new Date(first).getUTCFullYear(), new Date(first).getUTCMonth()];
  const DAY = 86_400_000;
  const format = (options, calendar = "") => new Intl.DateTimeFormat(tag() + calendar, { timeZone: "UTC", ...options });
  const hijri = (options) => format(options, "-u-ca-islamic-umalqura");
  const moon = (date) => date + settings.hijri * DAY;
  const length = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
  $("month-title").textContent = digits(format({ month: "long", year: "numeric" }).format(first));
  const range = [first, first + (length - 1) * DAY].map((d) => hijri({ month: "long", year: "numeric" }).format(moon(d)));
  $("month-hijri").textContent = `${digits([...new Set(range)].join(" – "))} · ${cityName(place, lang)}`;
  const table = $("month-table");
  table.replaceChildren();
  const head = add(add(table, "thead"), "tr");
  const names = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
  for (const text of [t("day"), t("hijriDay"), ...names.map((n) => t(n))]) add(head, "th", { scope: "col", textContent: text });
  const body = add(table, "tbody");
  for (let d = 1; d <= length; d++) {
    const date = Date.UTC(year, index, d);
    const plus = Math.round((date - Date.UTC(today.y, today.m - 1, today.d)) / DAY);
    const row = add(body, "tr", { className: `${plus === 0 ? "now" : ""} ${new Date(date).getUTCDay() === 5 ? "friday" : ""}` });
    const day = add(row, "th", { scope: "row" });
    add(day, "b", { textContent: digits(d) });
    add(day, "span", { textContent: format({ weekday: "short" }).format(date) });
    // The Hijri month is named where it begins.
    const h = hijri({ day: "numeric" }).formatToParts(moon(date)).find((p) => p.type === "day").value;
    const begins = d === 1 || Number(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", timeZone: "UTC" }).formatToParts(moon(date)).find((p) => p.type === "day").value) === 1;
    add(row, "td", { className: "hijri", textContent: `${digits(h)}${begins ? ` ${hijri({ month: "long" }).format(moon(date))}` : ""}` });
    const times = timesOn(settings, Date.now(), plus);
    for (const n of names) add(row, "td", { textContent: digits(times.find((p) => p.name === n)?.clock ?? "—") });
  }
  const box = table.parentElement;
  const now = table.querySelector(".now");
  box.scrollTop = now ? now.offsetTop - box.clientHeight / 2 : 0;
}
$("month-open").onclick = () => {
  month = 0;
  $("month").showModal();
  showMonth();
};
for (const [id, step] of [["month-before", -1], ["month-after", 1]])
  $(id).onclick = () => {
    month += step;
    showMonth();
  };

/** The month alone, on one sheet (see @media print); its name is also the PDF's. */
$("print").onclick = () => {
  const title = document.title;
  document.title = `${$("month-title").textContent} · ${cityName(settings.place, lang)}`;
  print();
  document.title = title;
};

// ——— Weather ———

const degrees = (c) => `${digits(Math.round(settings.weather === "f" ? c * 1.8 + 32 : c)).replace("-", "\u2212")}°`;
const skyIcon = (parent, code, day = true) => {
  const kind = kindOf(code);
  return add(parent, "i", { className: `sky ${kind === "Clear" ? (day ? "sun" : "moon") : kind.toLowerCase()}` });
};
/** 18° and 11°, the day's highest and lowest. */
function highLow(parent, day) {
  const box = add(parent, "span", { className: "high-low", dir: "ltr" });
  add(box, "b", { textContent: degrees(day.max) });
  add(box, "span", { textContent: degrees(day.min) });
}
/** What weatherOf() found, its days from today on. */
let forecast;
/** The weather is one small button above; the rest is in its window. */
async function showWeather() {
  const { place, weather } = settings;
  const wanted = !!place && weather !== "off";
  const found = wanted ? await weatherOf(place) : undefined;
  // The city or the setting may have changed meanwhile.
  if (place !== settings.place || weather !== settings.weather) return;
  const { y, m, d } = place ? dayInZone(place.tz) : {};
  const today = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const days = found?.days.filter((x) => x.date >= today) ?? [];
  forecast = days.length ? { now: found.now, days } : undefined;
  const button = $("weather");
  button.replaceChildren();
  // Offline with nothing kept, the window says why it is empty.
  button.hidden = !wanted || (!forecast && navigator.onLine);
  $("source").hidden = !forecast;
  if (!forecast) {
    skyIcon(button, 2);
    name(button, t("weather"));
    return;
  }
  skyIcon(button, forecast.now.code, forecast.now.day);
  add(button, "b", { dir: "ltr", textContent: degrees(forecast.now.t) });
  name(button, `${t("weather")}: ${degrees(forecast.now.t)}, ${t(`w${kindOf(forecast.now.code)}`)}`);
}
const weekday = (date) => new Intl.DateTimeFormat(tag(), { weekday: "long", timeZone: "UTC" }).format(Date.parse(date));

$("weather").onclick = () => {
  $("week-title").textContent = `${t("weather")} · ${cityName(settings.place, lang)}`;
  const [now, table, foot] = [$("week-now"), $("week-table"), document.querySelector("#week .credit")];
  for (const box of [now, table, foot]) box.replaceChildren();
  if (!forecast) add(now, "p", { textContent: t("weatherOffline") });
  else {
    skyIcon(now, forecast.now.code, forecast.now.day);
    add(now, "b", { dir: "ltr", textContent: degrees(forecast.now.t) });
    const words = add(now, "p");
    add(words, "span", { textContent: t(`w${kindOf(forecast.now.code)}`) });
    add(words, "small", { textContent: t("feelsLike", degrees(forecast.now.feels)) });
    for (const [i, day] of forecast.days.entries()) {
      const row = add(table, "tr");
      add(row, "th", { scope: "row", textContent: i ? weekday(day.date) : t("today") });
      const sky = add(row, "td");
      skyIcon(sky, day.code);
      add(sky, "span", { textContent: t(`w${kindOf(day.code)}`) });
      add(row, "td", { className: "chance", textContent: day.rain == null ? "" : t("chanceOfRain", digits(day.rain)) });
      highLow(add(row, "td"), day);
    }
    add(foot, "a", { href: "https://open-meteo.com/", textContent: t("weatherCredit") });
    foot.append(" (");
    add(foot, "a", { href: "https://creativecommons.org/licenses/by/4.0/", textContent: "CC BY 4.0" });
    foot.append(")");
  }
  $("week").showModal();
};

// ——— Search ———

/** With the search engine chosen in Chrome, never one of ours: the store's rule for new tab pages. A full address opens. */
$("search").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("query").value.trim();
  if (!text) return;
  if (/^https?:\/\/\S+$/i.test(text)) return (location.href = text);
  try {
    await chrome.search.query({ text, disposition: "CURRENT_TAB" });
  } catch {
    // Not reloaded since the search was added, chrome.search is missing: say it rather than do nothing.
    $("search-note").textContent = t("searchError");
    $("search-note").hidden = false;
    makeRoom();
    fitAll();
  }
};

// ——— Adhkar and tasbih ———

const which = () => (new Date().getHours() < 14 ? "morning" : "evening");
async function showAdhkar() {
  $("adhkar").hidden = !has("adhkar");
  const [items, counts] = [await adhkarOf(which()), await todayCounts()];
  const done = items.filter((x) => counts[which()][x.id] >= x.count).length;
  $("adhkar-title").textContent = t(`${which()}Title`);
  $("adhkar").className = which();
  $("adhkar").title = t("readAdhkar");
  $("adhkar").style.setProperty("--done", `${(done / items.length) * 100}%`);
  $("adhkar-count").textContent = t("progress", digits(done), digits(items.length));
}

async function showTasbih() {
  $("tasbih").hidden = !has("tasbih");
  const { phrase, n } = await get("tasbih", { phrase: 0, n: 0 });
  $("phrase").replaceChildren(...PHRASES.map(([words], i) => new Option(words, i)));
  $("phrase").value = phrase;
  $("count").textContent = digits(n);
  $("target").textContent = `/ ${digits(PHRASES[phrase][1])}`;
  $("tap").ariaLabel = `${t("tap")}: ${PHRASES[phrase][0]} ${digits(n)} / ${digits(PHRASES[phrase][1])}`;
  $("tap").style.setProperty("--done", `${Math.min(100, (n / PHRASES[phrase][1]) * 100)}%`);
  $("tap").classList.toggle("full", n >= PHRASES[phrase][1]);
}
let counting = Promise.resolve();
$("tap").onclick = () =>
  // One at a time: quick taps all count.
  (counting = counting.then(async () => {
    let { phrase, n } = await get("tasbih", { phrase: 0, n: 0 });
    if (n >= PHRASES[phrase][1]) [phrase, n] = [phrase < 3 ? (phrase + 1) % 3 : phrase, 0];
    await set({ tasbih: { phrase, n: n + 1 } });
  }));
$("tasbih-reset").onclick = async () => set({ tasbih: { phrase: Number($("phrase").value), n: 0 } });
$("phrase").onchange = (e) => set({ tasbih: { phrase: Number(e.target.value), n: 0 } });

// ——— Listening ———

const audio = new Audio();
audio.preload = "none";
/** What is loaded: { id, x } for an ayah, { id: "surah", s } for a surah. */
let track;
/** The surah to go on with: { s, at } in seconds. */
let place = await get("listening", { s: 1, at: 0 });
const tabs = new BroadcastChannel("audio");
tabs.onmessage = () => audio.pause();

const playing = (id) => track?.id === id && !audio.paused;
const three = (n) => String(n).padStart(3, "0");
const keep = () => {
  if (track?.id !== "surah" || audio.error) return;
  place = { s: track.s, at: Math.floor(audio.currentTime) };
  return set({ listening: place });
};

let icon;
/** For Chrome's media controls. They refuse the extension's own addresses: the icon is given as a blob. */
async function describe(words) {
  icon ??= URL.createObjectURL(await (await fetch("icons/icon-128.png")).blob());
  navigator.mediaSession.metadata = new MediaMetadata({ ...words, artwork: [{ src: icon, sizes: "128x128", type: "image/png" }] });
}

async function play(next, at = 0) {
  showNotice();
  const voice = reciterOf(settings);
  const [, , , , whole] = voice;
  const src = next.x ? ayahUrl(voice, next.x.s, next.x.a) : `https://cdn.mp3quran.net/audio/${whole}/${three(next.s)}.mp3`;
  if (track && audio.src !== src) await keep();
  track = next;
  // A piece of a surah (#t=from,to) that has been heard begins again, and does not go on past its end.
  const end = Number(/#t=.*,(.*)/.exec(src)?.[1] ?? Infinity);
  if (audio.src !== src || audio.currentTime >= end) {
    audio.src = src;
    audio.currentTime = at;
  } else if (audio.error) audio.load();
  void describe({ title: next.x ? reference(next.x) : t("surah", chapters[next.s - 1][lang === "ar" ? 0 : 1]), artist: reciterName(voice, lang), album: t("shortName") });
  tabs.postMessage("playing");
  await audio.play().catch((e) => {
    // Pressing pause, or another ayah, while it loads is no error.
    if (e.name === "AbortError") return;
    audio.pause();
    showNotice(true);
  });
}
/** What needs the internet, said when there is none. All the rest is on the device. */
function showNotice(failed = false) {
  const online = navigator.onLine;
  $("offline").hidden = online;
  $("offline").textContent = t("offlineShort");
  $("offline").title = t("offline");
  $("listen-note").hidden = online && !failed;
  $("listen-note").textContent = t(online ? "audioError" : "needsInternet");
  $("query").placeholder = t(online ? "searchWeb" : "searchOffline");
  showPlaying();
}
const playSurah = (s, at = 0) => play({ id: "surah", s }, at);

function showPlaying() {
  for (const b of document.querySelectorAll("[data-plays]")) {
    const on = playing(b.dataset.plays);
    b.classList.toggle("pause", on);
    b.classList.toggle("play", !on);
    b.disabled = !on && !navigator.onLine;
    name(b, t(b.disabled ? "needsInternet" : on ? "pauseAudio" : "listen"));
  }
  for (const id of ["surah", "next-surah"]) $(id).disabled = !navigator.onLine;
}
const time = (s) => digits(`${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`);
function showPosition() {
  const mine = track?.id === "surah";
  const [at, length] = mine ? [audio.currentTime, audio.duration] : [place.at, NaN];
  $("elapsed").textContent = length > 0 ? `${time(at)} / ${time(length)}` : time(at);
  $("seek").disabled = !(length > 0);
  if (!$("seek").matches(":active")) $("seek").value = length > 0 ? (at / length) * 1000 : 0;
  $("seek").style.setProperty("--at", `${$("seek").value / 10}%`);
}
function showListen() {
  $("listen").hidden = !has("listen");
  $("surah").replaceChildren(...chapters.map((c, i) => new Option(`${digits(i + 1)}. ${c[lang === "ar" ? 0 : 1]}`, i + 1)));
  $("surah").value = track?.s ?? place.s;
  name($("reciter"), t("changeReciter")).textContent = reciterName(reciterOf(settings), lang);
  $("play").dataset.plays = "surah";
  showPlaying();
  showPosition();
}
$("play").onclick = () => (playing("surah") ? audio.pause() : track?.id === "surah" ? play(track) : playSurah(place.s, place.at));
const change = (s) => {
  $("surah").value = s;
  return playSurah(s);
};
$("surah").onchange = (e) => change(Number(e.target.value));
$("next-surah").onclick = () => change((Number($("surah").value) % 114) + 1);
/** Another reciter, chosen in the settings: another pace, so the surah starts again. */
async function changeVoice() {
  const resume = !audio.paused && track;
  audio.pause();
  track = undefined;
  place = { ...place, at: 0 };
  await set({ listening: place });
  if (resume) await play(resume);
}
$("seek").oninput = (e) => (audio.currentTime = (e.target.value / 1000) * audio.duration);
for (const e of ["play", "pause", "emptied"]) audio.addEventListener(e, showPlaying);
for (const e of ["timeupdate", "durationchange"]) audio.addEventListener(e, showPosition);
audio.addEventListener("pause", keep);
audio.addEventListener("ended", () => track?.id === "surah" && track.s < 114 && change(track.s + 1));
setInterval(() => !audio.paused && keep(), 5000);
navigator.mediaSession.setActionHandler("play", () => track && play(track));
navigator.mediaSession.setActionHandler("pause", () => audio.pause());

// ——— The page ———

/** The user's colours, and the picture behind the page with as much of the page's colour over it as the text needs. */
async function showLook() {
  root.dataset.theme = settings.theme;
  wearColors(settings);
  const choice = settings.wallpaper;
  const { wallpaperImage, wallpaperTones } = choice === "custom" ? await chrome.storage.local.get(["wallpaperImage", "wallpaperTones"]) : {};
  const image = choice === "custom" ? wallpaperImage && `url("${wallpaperImage}")` : WALLPAPERS[choice];
  root.toggleAttribute("data-wallpaper", !!image);
  if (!image) return root.style.removeProperty("--wallpaper");
  // A large picture is not set again at each step of a slider.
  if (root.style.getPropertyValue("--wallpaper") !== image) root.style.setProperty("--wallpaper", image);
  root.style.setProperty("--fade", `${fadeOf(settings, wallpaperTones ?? tonesOf(image))}%`);
  root.style.setProperty("--blur", `${settings.blur}px`);
}

async function showAll() {
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  root.dataset.size = settings.size;
  await showLook();
  localStorage.setItem("theme", settings.theme);
  localStorage.setItem("newtab", settings.newtab ? "on" : "off");
  document.title = t("newtabTitle");
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  name($("theme"), t(isDark(settings) ? "toLight" : "toDark")).className = `icon ${isDark(settings) ? "sun" : "moon"}`;
  name($("settings"), t("tabSettings"));
  name($("to-saved"), t("tabSaved"));
  for (const b of document.querySelectorAll(".close")) name(b, t("close"));
  name($("next-surah"), t("nextSurah"));
  $("query").ariaLabel = t("searchWeb");
  name($("find"), t("search"));
  for (const [id, key] of [["site-address", "shortcutAddress"], ["site-name", "shortcutName"]]) $(id).ariaLabel = t(key);
  $("site-name").placeholder = t("shortcutName");
  name($("month-open"), t("monthOpen"));
  name($("month-before"), t("monthBefore"));
  name($("month-after"), t("monthAfter"));
  $("seek").ariaLabel = t("position");
  $("surah").ariaLabel = t("chooseSurah");
  $("phrase").ariaLabel = t("tasbih");
  $("clock").textContent = "";
  for (const kind of PASSAGES) {
    $(kind).hidden = !has(kind);
    if (!has(kind)) continue;
    if (!shown[kind]) await draw(kind);
    await showPassage(kind);
  }
  await showShortcuts(settings);
  tick();
  showListen();
  showNotice();
  await offerUpdate($("update"));
  await showTasbih();
  // Once every card has its place.
  fitAll();
  rearrange();
}

$("site").href = SITE;
$("theme").onclick = () => saveSettings({ theme: isDark(settings) ? "light" : "dark" });

/** The popup itself, beside the page. */
function openPanel(where) {
  $("frame").src = `popup.html?${where}`;
  $("panel").showModal();
}
$("settings").onclick = () => openPanel("tab=settings");
$("to-saved").onclick = () => openPanel("tab=saved");
$("reciter").onclick = () => openPanel("tab=settings#reciter-row");
$("city").onclick = () => openPanel("tab=prayer");
$("adhkar").onclick = () => openPanel(`tab=adhkar&which=${which()}`);
for (const dialog of document.querySelectorAll("dialog"))
  // The close button, or a click outside.
  dialog.onclick = (e) => {
    const box = dialog.getBoundingClientRect();
    const outside = e.target === dialog && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom);
    if (outside || e.target.classList.contains("close")) dialog.close();
  };
$("panel").onclose = () => $("frame").removeAttribute("src");

// Whatever changes it (this page, the popup, another tab), the page follows.
chrome.storage.onChanged.addListener(async (changes) => {
  if (changes.settings) {
    const { oldValue: old = {}, newValue: now } = changes.settings;
    const before = settings.reciter;
    settings = await getSettings();
    // Only the look: a colour or a slider being moved, many times a second.
    if (Object.keys(now).every((k) => LOOK.includes(k) || JSON.stringify(now[k]) === JSON.stringify(old[k]))) return showLook();
    if (!settings.newtab && document.visibilityState === "visible") return off();
    lang = await setLanguage(settings);
    if (settings.reciter !== before) await changeVoice();
    await showAll();
  } else if (changes.saved) for (const kind of PASSAGES) if (has(kind) && shown[kind]) await showPassage(kind);
  if (changes.wallpaperImage) await showLook();
  if (changes.sites) await showShortcuts(settings);
  if (changes.tasbih) await showTasbih();
  if (changes.counts) await showAdhkar();
  if (changes.update) await offerUpdate($("update"));
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", showAll);
for (const e of ["online", "offline"])
  addEventListener(e, () => {
    showNotice();
    void showWeather();
  });
setInterval(tick, 1000);
await showAll();
// The page appears once, whole (see newtab.css): with its fonts, the adhkar and the weather kept, but without waiting for the internet.
await Promise.race([Promise.all([late, document.fonts.ready]), new Promise((done) => setTimeout(done, 200))]);
fitAll();
root.dataset.ready = "";
