import { METHODS, cityName, countryName, methodName, methodOf, parseCities, searchCities, timesOn } from "./prayer.js";
import { RECITERS, reciterName, reciterOf } from "./reciters.js";
import "./select.js";
import { COLORS, PALETTES, WALLPAPERS, colorsOf, fadeOf, isDark, readPicture, tonesOf, unreadable, wearColors } from "./look.js";
import { ALARM, adhkarOf, digits, getSettings, labelOf, lastItem, lastPrayer, listOf, nextPrayer, notify, offerUpdate, pageOf, pickNext, reference, saveSettings, setLast, sinceOf, t, titleOf, todayCounts, toggleSaved, setLanguage } from "./core.js";

const $ = (id) => document.getElementById(id);
const PRESETS = [15, 30, 60, 120, 180, 360, 720, 1440];
const HALF_HOURS = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const TABS = ["home", "prayer", "adhkar", "saved", "settings"];
const root = document.documentElement;

let settings = await getSettings();
let lang = await setLanguage(settings);
let item = (await lastItem()) ?? (await pickNext(settings));
const asked = new URLSearchParams(location.search);
let tab = asked.get("tab") ?? "home";
let which = asked.get("which") ?? (new Date().getHours() < 14 ? "morning" : "evening");
let list = "saved";

/** Every word on the page, again when the language changes. */
function showWords() {
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  $("on").ariaLabel = t("enable");
  $("every").replaceChildren(...PRESETS.map((m) => new Option(t(`every${m}`), m)), new Option(t("everyCustom"), "custom"));
  $("city").placeholder = t("cityHint");
  $("before").replaceChildren(new Option(t("off"), 0), ...[5, 10, 15, 20, 30].map((m) => new Option(t("minutes", digits(m)), m)));
  $("reciter").replaceChildren(...RECITERS.map((r) => new Option(reciterName(r, lang), r[0])));
  $("hijri").replaceChildren(...[-2, -1, 0, 1, 2].map((d) => new Option(d ? `${d > 0 ? "+" : "\u2212"}${digits(Math.abs(d))}` : digits(0), d)));
  const hours = (from, to) => HALF_HOURS.filter((v) => v >= from && v <= to).map((v) => new Option(digits(v), v));
  $("morning").replaceChildren(new Option(t("afterFajr"), "auto"), ...hours("04:00", "11:30"), new Option(t("off"), "off"));
  $("evening").replaceChildren(new Option(t("afterAsr"), "auto"), ...hours("14:00", "22:30"), new Option(t("off"), "off"));
}

async function showItem() {
  $("label").textContent = labelOf(item);
  $("text").textContent = item.surah ? `﴿\u00a0${item.text}\u00a0﴾` : item.text;
  $("text").className = item.surah ? "quran" : "dhikr";
  $("scroll").scrollTop = 0;
  $("ref").textContent = reference(item) + (item.count > 1 ? ` · ${t(item.count <= 10 ? "timesFew" : "times", digits(item.count))}` : "");
  // The adhkar come with an English meaning; the ayahs' translations are on the site.
  $("meaning").textContent = (lang !== "ar" && item[lang]) || "";
  $("source").textContent = digits((lang === "ar" ? item.source : item.sourceEn) ?? "");
  $("open").href = pageOf(item);
  const saved = await listOf("saved");
  const isSaved = saved.some((x) => x.id === item.id);
  Object.assign($("save"), { textContent: t(isSaved ? "savedState" : "save"), title: isSaved ? t("unsave") : "", className: isSaved ? "on" : "" });
  const box = document.querySelector("#sources [value=saved]");
  box.disabled = !saved.length && !box.checked;
}

/** "14:30", with the day when it isn't today. */
function clock(at) {
  const time = digits(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(at));
  return at.toDateString() === new Date().toDateString() ? time : `${new Intl.DateTimeFormat(lang, { weekday: "long" }).format(at)} ${time}`;
}

/** The time of the next reminder, or why there is none. */
async function showStatus() {
  const alarm = await chrome.alarms.get(ALARM);
  const paused = settings.pausedUntil > Date.now();
  $("status").textContent = !settings.on || !alarm ? t("statusOff") : t(paused ? "statusPaused" : "statusNext", clock(new Date(alarm.scheduledTime)));
  $("pauseHour").hidden = $("pauseDay").hidden = paused;
  $("resume").hidden = !paused;
  await offerUpdate($("update"));
  $("blocked").hidden = (await chrome.notifications.getPermissionLevel()) !== "denied";
}

function showSettings({ custom = !PRESETS.includes(settings.minutes) } = {}) {
  root.dataset.theme = settings.theme;
  root.dataset.size = settings.size;
  wearColors(settings);
  // For theme.js and newtab-off.js, which can't wait for chrome.storage.
  localStorage.setItem("theme", settings.theme);
  localStorage.setItem("newtab", settings.newtab ? "on" : "off");
  for (const k of ["on", "quiet", "sticky", "silent", "newtab", "search", "shortcuts"]) $(k).checked = settings[k];
  // Every half hour, and the stored time when it is another one (1.0 took any minute).
  for (const k of ["quietFrom", "quietTo"]) $(k).replaceChildren(...[...new Set([...HALF_HOURS, settings[k]])].sort().map((v) => new Option(digits(v), v)));
  for (const k of ["quietFrom", "quietTo", "theme", "language", "numbers", "size", "before", "school", "morning", "evening", "weather"]) $(k).value = settings[k];
  for (const box of $("sources").querySelectorAll("input")) box.checked = settings.sources.includes(box.value);
  for (const box of $("parts").querySelectorAll("input")) box.checked = settings.parts.includes(box.value);
  $("parts").hidden = $("search-row").hidden = $("shortcuts-row").hidden = $("weather-row").hidden = $("hijri-row").hidden = $("reciter-row").hidden = $("wallpaper-row").hidden = !settings.newtab;
  showColors();
  if (settings.newtab) void showWallpapers();
  $("reciter").value = reciterOf(settings)[0];
  $("hijri").value = settings.hijri;
  $("every").value = custom ? "custom" : settings.minutes;
  $("custom-row").hidden = !custom;
  $("custom").value = settings.minutes;
  $("quiet-times").hidden = !settings.quiet;
  $("numbers-row").hidden = lang !== "ar";
  $("to-city").textContent = settings.place ? cityName(settings.place, lang) : t("chooseCity");
}

const add = (parent, tag, props) => Object.assign(parent.appendChild(document.createElement(tag)), props);
/** The pressed one of a pair of buttons. */
const press = (id, value) => $(id).querySelectorAll("button").forEach((b) => (b.ariaPressed = String(b.value === value)));

/** Many at once, from a slider or a colour being moved: the page follows now, and only the last of them is saved. */
let wanted;
function soon(patch) {
  settings = { ...settings, ...patch };
  wearColors(settings);
  const first = !wanted;
  wanted = { ...wanted, ...patch };
  if (first)
    setTimeout(async () => {
      const all = wanted;
      wanted = undefined;
      await saveSettings(all);
    }, 80);
}

const theme = () => (isDark(settings) ? "dark" : "light");
/** One theme's colours changed; "undefined" gives one back its original. */
const recolor = (patch) => ({ colors: { ...settings.colors, [theme()]: Object.fromEntries(Object.entries({ ...settings.colors[theme()], ...patch }).filter(([, v]) => v)) } });

/** The ready-made colours, and each colour of the theme in use. */
function showColors() {
  const same = (a, b) => ["light", "dark"].every((k) => COLORS.every((c) => a[k]?.[c] === b[k]?.[c]));
  $("palettes").replaceChildren();
  for (const [key, colors] of Object.entries(PALETTES)) {
    const b = add($("palettes"), "button", { type: "button", value: key, ariaPressed: String(same(colors, settings.colors)) });
    const { bg, accent } = colorsOf({ colors }, theme());
    const dot = add(b, "i");
    dot.style.setProperty("--page", bg);
    dot.style.setProperty("--mark", accent);
    add(b, "span", { textContent: t(`palette_${key}`) });
  }
  // Any other colour: opens the list of them all.
  const own = add($("palettes"), "button", { type: "button", value: "own", ariaPressed: String(!Object.values(PALETTES).some((colors) => same(colors, settings.colors))) });
  add(own, "i", { className: "any" });
  add(own, "span", { textContent: t("palette_own") });
  $("colors-of").textContent = t(isDark(settings) ? "colorsOfDark" : "colorsOfLight");
  const used = colorsOf(settings, theme());
  $("color-list").replaceChildren();
  for (const key of COLORS) {
    const row = add($("color-list"), "div", { className: "color" });
    add(row, "label", { htmlFor: `color-${key}`, textContent: t(`color_${key}`) });
    const back = add(row, "button", { type: "button", title: t("colorReset"), ariaLabel: `${t("colorReset")}: ${t(`color_${key}`)}`, disabled: !settings.colors[theme()]?.[key] });
    const code = add(row, "input", { type: "text", dir: "ltr", value: used[key], maxLength: 7, spellcheck: false, autocomplete: "off", ariaLabel: `${t(`color_${key}`)} (#rrggbb)` });
    const input = add(row, "input", { type: "color", id: `color-${key}`, value: used[key] });
    input.oninput = () => {
      code.value = input.value;
      back.disabled = false;
      soon(recolor({ [key]: input.value }));
      warn();
    };
    // Typed or pasted, with or without its #.
    code.onchange = () => {
      const typed = `#${code.value.trim().replace(/^#/, "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3").toLowerCase()}`;
      if (/^#[0-9a-f]{6}$/.test(typed)) void save(recolor({ [key]: typed }));
      else code.value = input.value;
    };
    input.onchange = () => save(recolor({ [key]: input.value }));
    back.onclick = () => save(recolor({ [key]: undefined }));
  }
  warn();
  $("colors-reset").hidden = same(PALETTES.paper, settings.colors);
}
/** Said, not forbidden: the colours are the user's. */
function warn() {
  const hard = unreadable(colorsOf(settings, theme()));
  $("colors-warning").hidden = !hard.length;
  $("colors-warning").textContent = hard.length ? t("colorsHard", hard.map((k) => t(`color_${k}`)).join(lang === "ar" ? "، " : ", ")) : "";
}

/** The new tab's background: none, a ready-made one, or the user's picture, with its veil and its blur. */
async function showWallpapers() {
  const { wallpaperImage, wallpaperTones } = await chrome.storage.local.get(["wallpaperImage", "wallpaperTones"]);
  const { wallpaper, fade, blur } = settings;
  $("wallpapers").replaceChildren();
  for (const [value, image] of [["custom", wallpaperImage && `url("${wallpaperImage}")`], ["off"], ...Object.entries(WALLPAPERS)]) {
    const b = add($("wallpapers"), "button", { type: "button", value, ariaPressed: String(wallpaper === value), className: value === "custom" && !image ? "add" : "" });
    if (image) b.style.backgroundImage = image;
    add(b, "span", { textContent: t(`wp_${value}`) });
  }
  $("picture").textContent = t("pictureChange");
  document.querySelector(".picture").hidden = !wallpaperImage;
  const on = wallpaper !== "off";
  for (const row of document.querySelectorAll(".slide")) row.hidden = !on;
  if (!on) return;
  $("fade").value = fadeOf(settings, wallpaper === "custom" ? (wallpaperTones ?? []) : tonesOf(WALLPAPERS[wallpaper]));
  $("fade-auto").hidden = fade === "auto";
  $("blur").value = blur;
}

/** The saved or the recent items: a tap shows one in full. */
async function showList() {
  press("lists", list);
  const items = (await listOf(list)).slice(0, list === "recent" ? 20 : undefined);
  $("items").replaceChildren();
  for (const x of items) {
    const row = add($("items"), "div", { className: "item" });
    const show = add(row, "button", { type: "button", className: "show" });
    add(show, "span", { textContent: titleOf(x) });
    add(show, "p", { lang: "ar", dir: "rtl", textContent: x.text, className: x.surah ? "quran" : "" });
    show.addEventListener("click", async () => {
      item = x;
      await setLast(x);
      await showTab("home");
    });
    if (list === "recent") continue;
    add(row, "button", { type: "button", className: "remove", title: t("remove"), ariaLabel: t("remove") }).addEventListener("click", async () => {
      await toggleSaved(x.id);
      await showList();
    });
  }
  if (!items.length) add($("items"), "p", { className: "empty", textContent: t(`${list}Empty`) });
}

/** The next prayer and the time left. Returns that prayer. */
function showNext(now) {
  const next = nextPrayer(settings, now);
  const left = Math.max(1, Math.ceil((next.at - now) / 60_000));
  $("next-name").textContent = `${t(next.name)} ${digits(next.clock)}`;
  $("next-in").textContent = left < 60 ? t("inMinutes", digits(left)) : t("inHours", digits(Math.floor(left / 60)), digits(left % 60));
  $("since").textContent = sinceOf(lastPrayer(settings, now), now);
  return next;
}

let shownNext;
/** Today's prayers at the chosen city, or the city to choose. */
function showPrayer({ choosing = !settings.place } = {}) {
  $("city-picker").hidden = !choosing;
  $("times").hidden = choosing;
  if (choosing) return;
  const now = Date.now();
  const next = showNext(now);
  shownNext = next.at;
  $("change-city").textContent = cityName(settings.place, lang);
  $("change-city").title = t("changeCity");
  $("prayers").replaceChildren();
  for (const p of timesOn(settings, now)) {
    const row = add($("prayers"), "div", { className: p.name === "Sunrise" ? "prayer sun" : p.at === next.at ? "prayer is-next" : "prayer" });
    add(row, "span", { textContent: t(p.name) });
    add(row, "time", { textContent: digits(p.clock) });
    if (p.name === "Sunrise") continue;
    const box = add(row, "label", { className: "switch" });
    const input = add(box, "input", { type: "checkbox", role: "switch", checked: settings.alerts.includes(p.name), ariaLabel: t("alertFor", t(p.name)) });
    add(box, "span");
    input.value = p.name;
    // Read from the switches themselves: two quick taps must not undo each other.
    input.addEventListener("change", () => save({ alerts: [...$("prayers").querySelectorAll("input:checked")].map((x) => x.value) }));
  }
  const auto = methodName(methodOf({ ...settings, method: "auto" }), lang);
  $("method").replaceChildren(new Option(`${t("auto")}: ${auto}`, "auto"), ...METHODS.map((m) => new Option(methodName(m, lang), m)));
  $("method").value = settings.method;
}

let cities;
async function findCities() {
  cities ??= parseCities(await (await fetch("data/cities.json")).json());
  const q = $("city").value;
  const found = searchCities(cities, q);
  $("cities").replaceChildren();
  for (const { latin, arabic, cc, lat, lng, tz } of found) {
    const c = { latin, arabic, cc, lat, lng, tz };
    const b = add($("cities"), "button", { type: "button", textContent: cityName(c, lang) });
    add(b, "span", { textContent: countryName(c.cc, lang) });
    b.addEventListener("click", async () => {
      await save({ place: c });
      $("city").value = "";
      $("cities").replaceChildren();
      showPrayer();
    });
  }
  if (!found.length && q.trim().length > 1) add($("cities"), "p", { className: "note", textContent: t("noCity") });
}

/** The morning or evening adhkar with their counters, which start again every day. */
async function showAdhkar() {
  press("which", which);
  const items = await adhkarOf(which);
  const counts = await todayCounts();
  const said = counts[which];
  const progress = () => ($("progress").textContent = t("progress", digits(items.filter((x) => said[x.id] >= x.count).length), digits(items.length)));
  $("dhikr-list").replaceChildren();
  for (const x of items) {
    const card = add($("dhikr-list"), "article", { className: "step" });
    add(card, "p", { className: "dhikr", lang: "ar", dir: "rtl", textContent: x.text });
    if (lang === "en") add(card, "p", { className: "meaning", textContent: x.en });
    const foot = add(card, "footer");
    add(foot, "p", { className: "from", textContent: digits(lang === "ar" ? x.source : x.sourceEn) });
    const all = x.count > 1 && add(foot, "button", { type: "button", className: "all", textContent: t("allDone") });
    const count = add(foot, "button", { type: "button", className: "count" });
    const show = () => {
      const left = x.count - (said[x.id] ?? 0);
      card.classList.toggle("done", left <= 0);
      count.textContent = left > 0 ? digits(left) : "✓";
      count.ariaLabel = left > 0 ? t("remaining", digits(left)) : t("allDone");
      if (all) all.hidden = left <= 0;
      progress();
    };
    const say = async (n) => {
      said[x.id] = n;
      show();
      await chrome.storage.local.set({ counts });
    };
    // Once done, a tap starts it again.
    count.addEventListener("click", () => say((said[x.id] ?? 0) >= x.count ? 0 : (said[x.id] ?? 0) + 1));
    if (all) all.addEventListener("click", () => say(x.count));
    show();
  }
}

async function showTab(name) {
  tab = name;
  for (const id of TABS) $(id).hidden = id !== name;
  for (const b of document.querySelectorAll("nav button")) b.ariaCurrent = b.dataset.tab === name ? "page" : null;
  if (name === "home") await showItem();
  else if (name === "prayer") showPrayer();
  else if (name === "adhkar") await showAdhkar();
  else if (name === "saved") await showList();
}

async function save(patch, view) {
  settings = await saveSettings(patch);
  showSettings(view);
  await showStatus();
}

document.querySelector("nav").addEventListener("click", (e) => e.target.dataset.tab && showTab(e.target.dataset.tab));
for (const k of ["on", "quiet", "sticky", "silent", "newtab", "search", "shortcuts"]) $(k).addEventListener("change", (e) => save({ [k]: e.target.checked }));
for (const k of ["quietFrom", "quietTo", "theme", "size", "weather"]) $(k).addEventListener("change", (e) => save({ [k]: e.target.value }));
for (const k of ["language", "numbers"])
  $(k).addEventListener("change", async (e) => {
    lang = await setLanguage({ ...settings, [k]: e.target.value });
    showWords();
    await save({ [k]: e.target.value });
  });
$("sources").addEventListener("change", async () => {
  const sources = [...$("sources").querySelectorAll("input:checked")].map((x) => x.value);
  // One source at least: the last one can't be turned off.
  await save(sources.length ? { sources } : {});
  await showItem();
});
$("parts").addEventListener("change", () => save({ parts: [...$("parts").querySelectorAll("input:checked")].map((x) => x.value) }));
$("palettes").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.value !== "own") return void save({ colors: PALETTES[b.value] });
  $("colors").open = true;
  $("colors").scrollIntoView();
});
$("colors-reset").addEventListener("click", () => save({ colors: PALETTES.paper }));
$("wallpapers").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.classList.contains("add")) $("wallpaper-file").click();
  else void save({ wallpaper: b.value });
});
$("picture").addEventListener("click", () => $("wallpaper-file").click());
$("picture-remove").addEventListener("click", async () => {
  await chrome.storage.local.remove(["wallpaperImage", "wallpaperTones"]);
  await save(settings.wallpaper === "custom" ? { wallpaper: "off" } : {});
});
$("wallpaper-file").addEventListener("change", async (e) => {
  const [file] = e.target.files;
  if (!file) return;
  $("wallpaper-error").hidden = true;
  try {
    await chrome.storage.local.set(await readPicture(file));
    await save({ wallpaper: "custom", fade: "auto" });
  } catch {
    $("wallpaper-error").hidden = false;
  }
  // The same file can be chosen again.
  e.target.value = "";
});
$("fade").addEventListener("input", (e) => {
  soon({ fade: Number(e.target.value) });
  $("fade-auto").hidden = false;
});
$("fade-auto").addEventListener("click", () => save({ fade: "auto" }));
$("blur").addEventListener("input", (e) => soon({ blur: Number(e.target.value) }));
$("to-city").addEventListener("click", () => showTab("prayer"));
$("reciter").addEventListener("change", (e) => save({ reciter: e.target.value }));
$("hijri").addEventListener("change", (e) => save({ hijri: Number(e.target.value) }));
$("every").addEventListener("change", async (e) => {
  if (e.target.value !== "custom") return save({ minutes: Number(e.target.value) });
  showSettings({ custom: true });
  $("custom").select();
});
$("custom").addEventListener("change", (e) => {
  if (e.target.value && e.target.checkValidity()) void save({ minutes: Number(e.target.value) }, { custom: true });
});
$("pauseHour").addEventListener("click", () => save({ pausedUntil: Date.now() + 3_600_000 }));
$("pauseDay").addEventListener("click", () => {
  const morning = new Date();
  morning.setDate(morning.getDate() + 1);
  morning.setHours(7, 0, 0, 0);
  void save({ pausedUntil: morning.getTime() });
});
$("city").addEventListener("input", findCities);
$("change-city").addEventListener("click", () => {
  showPrayer({ choosing: true });
  $("city").focus();
});
$("before").addEventListener("change", (e) => save({ before: Number(e.target.value) }));
for (const k of ["method", "school"])
  $(k).addEventListener("change", async (e) => {
    await save({ [k]: e.target.value === "auto" ? "auto" : Number(e.target.value) });
    showPrayer();
  });
for (const k of ["morning", "evening"]) $(k).addEventListener("change", (e) => save({ [k]: e.target.value }));
$("which").addEventListener("click", (e) => {
  if (!e.target.value) return;
  which = e.target.value;
  void showAdhkar();
});
$("lists").addEventListener("click", (e) => {
  if (!e.target.value) return;
  list = e.target.value;
  void showList();
});
// The countdown; the whole list only when another prayer is next.
setInterval(() => tab === "prayer" && !$("times").hidden && showNext(Date.now()).at !== shownNext && showPrayer(), 15_000);
$("resume").addEventListener("click", () => save({ pausedUntil: 0 }));
$("shortcut").addEventListener("click", () => chrome.tabs.create({ url: "chrome://extensions/shortcuts" }));

$("another").addEventListener("click", async () => {
  item = await pickNext(settings);
  await showItem();
});
$("save").addEventListener("click", async () => {
  await toggleSaved(item.id);
  await showItem();
});
$("copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText([$("text").textContent, $("meaning").textContent, reference(item), $("source").textContent].filter(Boolean).join("\n"));
  Object.assign($("copy"), { textContent: t("copied"), className: "done" });
  setTimeout(() => Object.assign($("copy"), { textContent: t("copy"), className: "" }), 1500);
});
$("send").addEventListener("click", async () => {
  item = await pickNext(settings);
  await showItem();
  await notify(item, settings);
});

// Beside the new tab page: Escape closes it from here too.
if (parent !== window) addEventListener("keydown", (e) => e.key === "Escape" && parent.document.getElementById("panel").close());

showWords();
showSettings();
await showTab(tab);
await showStatus();
if (location.hash) $(location.hash.slice(1))?.scrollIntoView();
$("key").textContent = (await chrome.commands.getAll()).find((c) => c.name === "show-now")?.shortcut || t("shortcutNone");
