import { ALARM, digits, getSettings, labelOf, lastItem, listOf, notify, pageOf, pickNext, reference, saveSettings, setLast, t, titleOf, toggleSaved, setLanguage } from "./core.js";

const $ = (id) => document.getElementById(id);
const PRESETS = [15, 30, 60, 120, 180, 360, 720, 1440];
const HALF_HOURS = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const TABS = ["home", "saved", "recent", "settings"];
const root = document.documentElement;

let settings = await getSettings();
let lang = await setLanguage(settings.language);
let item = (await lastItem()) ?? (await pickNext(settings));
let tab = "home";

/** Every word on the page, again when the language changes. */
function showWords() {
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  $("on").ariaLabel = t("enable");
  $("every").replaceChildren(...PRESETS.map((m) => new Option(t(`every${m}`), m)), new Option(t("everyCustom"), "custom"));
}

async function showItem() {
  $("label").textContent = labelOf(item);
  $("text").textContent = item.surah ? `﴿\u00a0${item.text}\u00a0﴾` : item.text;
  $("text").className = item.surah ? "quran" : "dhikr";
  $("scroll").scrollTop = 0;
  $("ref").textContent = reference(item) + (item.count > 1 ? ` · ${t(item.count <= 10 ? "timesFew" : "times", digits(item.count))}` : "");
  // The adhkar come with an English meaning; the ayahs' translations are on the site.
  $("meaning").textContent = (lang === "en" && item.en) || "";
  $("source").textContent = (lang === "ar" ? item.source : item.sourceEn) ?? "";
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
  $("blocked").hidden = (await chrome.notifications.getPermissionLevel()) !== "denied";
}

function showSettings({ custom = !PRESETS.includes(settings.minutes) } = {}) {
  root.dataset.theme = settings.theme;
  root.dataset.size = settings.size;
  localStorage.setItem("theme", settings.theme);
  for (const k of ["on", "quiet", "sticky", "silent"]) $(k).checked = settings[k];
  // Every half hour, and the stored time when it is another one (1.0 took any minute).
  for (const k of ["quietFrom", "quietTo"]) $(k).replaceChildren(...[...new Set([...HALF_HOURS, settings[k]])].sort().map((v) => new Option(digits(v), v)));
  for (const k of ["quietFrom", "quietTo", "theme", "language", "size"]) $(k).value = settings[k];
  for (const box of $("sources").querySelectorAll("input")) box.checked = settings.sources.includes(box.value);
  $("every").value = custom ? "custom" : settings.minutes;
  $("custom-row").hidden = !custom;
  $("custom").value = settings.minutes;
  $("quiet-times").hidden = !settings.quiet;
}

/** The saved or the recent items: a tap shows one in full. */
async function showList(key) {
  const items = (await listOf(key)).slice(0, key === "recent" ? 20 : undefined);
  $(key).replaceChildren(
    ...items.map((x) => {
      const row = document.createElement("div");
      row.className = "item";
      const show = row.appendChild(document.createElement("button"));
      show.type = "button";
      show.className = "show";
      show.appendChild(document.createElement("span")).textContent = titleOf(x);
      const text = show.appendChild(document.createElement("p"));
      Object.assign(text, { lang: "ar", dir: "rtl", textContent: x.text, className: x.surah ? "quran" : "" });
      show.addEventListener("click", async () => {
        item = x;
        await setLast(x);
        await showTab("home");
      });
      if (key === "saved") {
        const remove = row.appendChild(document.createElement("button"));
        Object.assign(remove, { type: "button", className: "remove", title: t("remove"), ariaLabel: t("remove") });
        remove.addEventListener("click", async () => {
          await toggleSaved(x.id);
          await showList(key);
        });
      }
      return row;
    }),
  );
  if (!items.length) Object.assign($(key).appendChild(document.createElement("p")), { className: "empty", textContent: t(`${key}Empty`) });
}

async function showTab(name) {
  tab = name;
  for (const id of TABS) $(id).hidden = id !== name;
  for (const b of document.querySelectorAll("nav button")) b.ariaCurrent = b.dataset.tab === name ? "page" : null;
  if (name === "home") await showItem();
  else if (name !== "settings") await showList(name);
}

async function save(patch, view) {
  settings = await saveSettings(patch);
  showSettings(view);
  await showStatus();
}

document.querySelector("nav").addEventListener("click", (e) => e.target.dataset.tab && showTab(e.target.dataset.tab));
for (const k of ["on", "quiet", "sticky", "silent"]) $(k).addEventListener("change", (e) => save({ [k]: e.target.checked }));
for (const k of ["quietFrom", "quietTo", "theme", "size"]) $(k).addEventListener("change", (e) => save({ [k]: e.target.value }));
$("language").addEventListener("change", async (e) => {
  lang = await setLanguage(e.target.value);
  showWords();
  await save({ language: e.target.value });
});
$("sources").addEventListener("change", async () => {
  const sources = [...$("sources").querySelectorAll("input:checked")].map((x) => x.value);
  // One source at least: the last one can't be turned off.
  await save(sources.length ? { sources } : {});
  await showItem();
});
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

showWords();
showSettings();
await showTab(tab);
await showStatus();
$("key").textContent = (await chrome.commands.getAll()).find((c) => c.name === "show-now")?.shortcut || t("shortcutNone");
