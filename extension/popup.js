import { ALARM, digits, getSettings, isQuiet, notify, pageOf, pickNext, reference, saveSettings, t } from "./core.js";

const $ = (id) => document.getElementById(id);
const PRESETS = [15, 30, 60, 120, 180, 360, 720, 1440];
const lang = t("lang");
document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
$("on").ariaLabel = t("enable");
for (const m of PRESETS) $("every").add(new Option(t(`every${m}`), m));
$("every").add(new Option(t("everyCustom"), "custom"));

let settings = await getSettings();
let item = (await chrome.storage.local.get("last")).last ?? (await pickNext(settings.kind));

function showItem() {
  $("text").textContent = item.surah ? `﴿\u00a0${item.text}\u00a0﴾` : item.text;
  $("text").classList.toggle("dhikr", !item.surah);
  $("text").scrollTop = 0;
  $("ref").textContent = reference(item);
  $("source").textContent = item.source ?? "";
  $("open").href = pageOf(item);
}

/** What will happen next: the time of the next reminder, or why there is none. */
async function showStatus() {
  const alarm = await chrome.alarms.get(ALARM);
  const at = alarm && new Date(alarm.scheduledTime);
  const clock = at && digits(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(at));
  $("status").textContent = !settings.on || !at ? t("statusOff") : isQuiet(settings, at) ? t("statusQuiet", digits(settings.quietTo)) : t("statusNext", clock);
  $("blocked").hidden = (await chrome.notifications.getPermissionLevel()) !== "denied";
}

function showSettings({ custom = !PRESETS.includes(settings.minutes) } = {}) {
  for (const k of ["on", "quiet", "sticky"]) $(k).checked = settings[k];
  for (const k of ["quietFrom", "quietTo"]) $(k).value = settings[k];
  document.querySelector(`[name=kind][value=${settings.kind}]`).checked = true;
  $("every").value = custom ? "custom" : settings.minutes;
  $("custom-row").hidden = !custom;
  $("custom").value = settings.minutes;
  $("quiet-times").hidden = !settings.quiet;
}

async function save(patch, view) {
  settings = await saveSettings(patch);
  showSettings(view);
  await showStatus();
}

for (const k of ["on", "quiet", "sticky"]) $(k).addEventListener("change", (e) => save({ [k]: e.target.checked }));
for (const k of ["quietFrom", "quietTo"]) $(k).addEventListener("change", (e) => e.target.value && save({ [k]: e.target.value }));
$("kind").addEventListener("change", async (e) => {
  await save({ kind: e.target.value });
  if (settings.kind !== "both" && item.type !== settings.kind) {
    item = await pickNext(settings.kind);
    showItem();
  }
});
$("every").addEventListener("change", async (e) => {
  if (e.target.value !== "custom") return save({ minutes: Number(e.target.value) });
  showSettings({ custom: true });
  $("custom").select();
});
$("custom").addEventListener("change", (e) => {
  if (e.target.value && e.target.checkValidity()) void save({ minutes: Number(e.target.value) }, { custom: true });
});

$("another").addEventListener("click", async () => {
  item = await pickNext(settings.kind);
  showItem();
});
$("copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(`${$("text").textContent}\n${reference(item)}`);
  $("copy").textContent = t("copied");
  setTimeout(() => ($("copy").textContent = t("copy")), 1500);
});
$("send").addEventListener("click", async () => {
  item = await pickNext(settings.kind);
  showItem();
  await notify(item, settings.sticky);
});

showItem();
showSettings();
await showStatus();
