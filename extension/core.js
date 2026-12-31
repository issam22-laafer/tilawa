// Shared by the background worker and the popup: settings, strings, the random choice, the schedule and the notification.
import { PRAYERS, cityName, timesOn } from "./prayer.js";

export const SITE = "https://www.rahiquna.com";
export const ALARM = "reminder";
const MINUTE = 60_000;

export const DEFAULTS = {
  on: true,
  sources: ["ayah", "quranDua", "sunnahDua", "adhkar"], // and "saved"
  minutes: 60,
  quiet: true,
  quietFrom: "23:00",
  quietTo: "07:00",
  pausedUntil: 0,
  sticky: false, // keep the notification on screen until it is closed
  silent: false,
  theme: "light", // "dark" | "auto": the system's
  language: "auto", // "ar" | "en" | "fr"
  numbers: "western", // 123; or "eastern" (١٢٣), for the Arabic interface
  size: "m", // "s" | "l"
  colors: { light: {}, dark: {} }, // the user's own, by name (COLORS in look.js)
  place: null, // the chosen city: { latin, arabic, cc, lat, lng, tz }
  method: "auto", // the country's, or a number of the site's list
  school: "auto", // 0 majority, 1 Hanafi
  alerts: [...PRAYERS],
  before: 0, // one more alert, so many minutes before each prayer
  morning: "auto", // when the morning adhkar come: "auto" (after Fajr), "off" or "HH:mm"
  evening: "auto", // after Asr
  // The new tab page
  newtab: true,
  wallpaper: "off", // one of WALLPAPERS (look.js), or "custom": the user's picture, kept apart as `wallpaperImage`
  fade: "auto", // hundredths of the page's colour over it, or as much as the text needs
  blur: 0, // of the picture, in pixels
  search: true, // its search box
  shortcuts: true, // the user's own sites, kept apart as `sites`
  weather: "c", // or "f", or "off": nothing is asked of Open-Meteo then
  parts: ["ayah", "dua", "hadith", "prayer", "listen", "adhkar", "tasbih"],
  reciter: "minshawi",
  hijri: 0, // days added to the Umm al-Qura date: some countries start the month later
};

/** Stored settings, completed; 1.0 had one `kind` ("ayah", "dua" or "both") where there are now several sources. */
export function withDefaults({ kind, ...stored } = {}) {
  // Up to 1.3.10 ١٢٣ was the default, called "arabic", and saved with any other setting: it was nobody's choice.
  if (stored.numbers === "arabic") delete stored.numbers;
  if (kind && !stored.sources) stored.sources = kind === "ayah" ? ["ayah"] : kind === "dua" ? ["quranDua", "sunnahDua", "adhkar"] : DEFAULTS.sources;
  return { ...DEFAULTS, ...stored };
}
export const getSettings = async () => withDefaults((await chrome.storage.local.get("settings")).settings);

let saving = Promise.resolve();
/** Saves, and moves the alarms when what drives them changed. One save at a time: two at once could leave the first one's alarm. */
export const saveSettings = (patch) => (saving = saving.catch(() => {}).then(() => apply(patch)));
async function apply(patch) {
  const before = await getSettings();
  const next = { ...before, ...patch };
  await chrome.storage.local.set({ settings: next });
  const changed = (...keys) => keys.some((k) => next[k] !== before[k]);
  if (changed("on", "minutes")) await schedule(next);
  else if (changed("quiet", "quietFrom", "quietTo", "pausedUntil")) await schedule(next, { keep: true });
  if (changed("on", "place", "method", "school", "alerts", "before", "morning", "evening", "quiet", "quietFrom", "quietTo")) await scheduleTimes(next);
  return next;
}

// ——— When ———

const parts = (hhmm) => hhmm.split(":").map(Number);
/** Inside the quiet hours, which may run past midnight (23:00 → 07:00). */
export function isQuiet(s, at = new Date()) {
  if (!s.quiet || s.quietFrom === s.quietTo) return false;
  const [now, from, to] = [[at.getHours(), at.getMinutes()], parts(s.quietFrom), parts(s.quietTo)].map(([h, m]) => h * 60 + m);
  return from < to ? now >= from && now < to : now >= from || now < to;
}

/** The first moment from `at` on when a reminder may come: after the pause, outside the quiet hours. */
export function allowedFrom(s, at) {
  const d = new Date(Math.max(at, s.pausedUntil));
  if (!isQuiet(s, d)) return d;
  const end = new Date(d);
  end.setHours(...parts(s.quietTo), 0, 0);
  if (end <= d) end.setDate(end.getDate() + 1);
  return end;
}

/** Sets the next reminder. `keep` counts the interval from the last one instead of from now. */
export async function schedule(s, { keep = false } = {}) {
  await chrome.alarms.clear(ALARM);
  if (!s.on) return;
  const now = Date.now();
  const armedAt = (keep && (await chrome.storage.local.get("armedAt")).armedAt) || now;
  const due = armedAt + s.minutes * MINUTE;
  const next = due > now ? due : now + s.minutes * MINUTE;
  await chrome.storage.local.set({ armedAt });
  // Every reminder sets the following one; the period is only there in case that is ever missed.
  await chrome.alarms.create(ALARM, { when: allowedFrom(s, next).getTime(), periodInMinutes: s.minutes });
}

/** Chrome may drop alarms when it restarts: put a missing one back, leave a running one alone. */
export async function ensureScheduled() {
  const s = await getSettings();
  if (s.on && !(await chrome.alarms.get(ALARM))) await schedule(s);
  // An alarm missed while Chrome was closed is still there, about to come: only the absent ones are set.
  for (const [name, set] of Object.entries(TIMES)) if (!(await chrome.alarms.get(name))) await set(s);
}

// ——— Prayers, and the morning and evening adhkar ———

const LATE = 30 * MINUTE;
/** Yesterday to tomorrow: Isha can fall after midnight, and the next prayer may be tomorrow's Fajr. */
const around = (s, now) => [-1, 0, 1].flatMap((plus) => timesOn(s, now, plus)).filter((p) => p.name !== "Sunrise").sort((a, b) => a.at - b.at);
export const nextPrayer = (s, now) => around(s, now).find((p) => p.at > now);
/** The last prayer called, for the time since its adhan. */
export const lastPrayer = (s, now) => around(s, now).findLast((p) => p.at <= now);

/** When the next prayer alert comes. */
export function nextAlert(s, now) {
  const moments = around(s, now).filter((p) => s.alerts.includes(p.name)).flatMap((p) => (s.before ? [p.at - s.before * MINUTE, p.at] : [p.at]));
  return moments.filter((at) => at > now).sort((a, b) => a - b)[0];
}
/** What to say now: the prayer whose time has come (late by half an hour at most), or the one coming within `before`. */
export function dueAlert(s, now) {
  const mine = around(s, now).filter((p) => s.alerts.includes(p.name));
  return mine.findLast((p) => p.at <= now && now - p.at < LATE) ?? mine.find((p) => p.at > now && p.at - now <= s.before * MINUTE);
}

/** When the morning or evening adhkar next come. "auto": 20 minutes after Fajr or Asr, out of the quiet hours; 07:00 or 17:00 without a city. */
export function nextAdhkar(s, which, now) {
  const choice = s[which];
  if (choice === "off") return undefined;
  for (const plus of [0, 1, 2]) {
    let at;
    if (choice === "auto" && s.place) at = timesOn(s, now, plus).find((p) => p.name === (which === "morning" ? "Fajr" : "Asr"))?.at + 20 * MINUTE;
    if (!at) {
      const d = new Date(now);
      d.setDate(d.getDate() + plus);
      at = d.setHours(...parts(choice === "auto" ? (which === "morning" ? "07:00" : "17:00") : choice), 0, 0);
    }
    if (choice === "auto") at = allowedFrom({ ...s, pausedUntil: 0 }, at).getTime();
    if (at > now) return at;
  }
}
/** Whether adhkar due at `at` still make sense now: Chrome may have been closed. */
export function adhkarStillFit(s, which, at, now) {
  if (now - at < LATE) return true;
  const d = new Date(now);
  return d.toDateString() === new Date(at).toDateString() && !isQuiet(s, d) && (which === "evening" || d.getHours() < 12);
}

async function setAlarm(name, when) {
  await chrome.alarms.clear(name);
  if (when) await chrome.alarms.create(name, { when });
}
/** The other alarms: each sets its own next one. */
export const TIMES = {
  prayer: (s) => setAlarm("prayer", s.on && s.place && nextAlert(s, Date.now())),
  "adhkar-morning": (s) => setAlarm("adhkar-morning", s.on && nextAdhkar(s, "morning", Date.now())),
  "adhkar-evening": (s) => setAlarm("adhkar-evening", s.on && nextAdhkar(s, "evening", Date.now())),
};
export const scheduleTimes = (s) => Promise.all(Object.values(TIMES).map((set) => set(s)));

/** "35 min since the Dhuhr adhan". */
export function sinceOf(prayer, now) {
  const gone = Math.floor((now - prayer.at) / MINUTE);
  if (gone < 1) return t("prayerNow", t(prayer.name));
  return gone < 60 ? t("sinceMinutes", t(prayer.name), digits(gone)) : t("sinceHours", t(prayer.name), digits(Math.floor(gone / 60)), digits(gone % 60));
}

// ——— What ———

let data;
const load = () =>
  (data ??= fetch(chrome.runtime.getURL("data/items.json"))
    .then((r) => r.json())
    .then((d) => ({ ...d, byId: new Map([...d.ayahs, ...d.sunnah, ...d.adhkar, ...d.hadiths].map((x) => [x.id, x])) })));

/** What the new tab page shows. The hadiths come there only, never in a notification. */
export async function pools() {
  const { ayahs, sunnah, hadiths } = await load();
  return { ayah: ayahs, quranDua: ayahs.filter((x) => x.dua), sunnahDua: sunnah, hadith: hadiths };
}
/** The 114 names: [Arabic, Latin]. */
export const surahs = async () => (await load()).surahs;

const stored = async (key) => (await chrome.storage.local.get(key))[key];
/** The items of a stored list of ids ("saved" or "recent"), newest first. */
export async function listOf(key) {
  const { byId } = await load();
  return ((await stored(key)) ?? []).map((id) => byId.get(id)).filter(Boolean);
}
export const itemById = async (id) => (await load()).byId.get(id);
export const lastItem = async () => itemById(await stored("last"));
export const setLast = (item) => chrome.storage.local.set({ last: item.id });

/** Saves the item, or removes it when it is already saved. Returns whether it is saved now. */
export async function toggleSaved(id) {
  const saved = (await stored("saved")) ?? [];
  const has = saved.includes(id);
  await chrome.storage.local.set({ saved: has ? saved.filter((x) => x !== id) : [id, ...saved] });
  return !has;
}

/** Morning adhkar until noon, evening adhkar from mid-afternoon, the others at any time. */
export const fitsHour = (item, hour) => !item.when || (item.when === 1 ? hour >= 4 && hour < 12 : hour >= 15 && hour < 22);

/** The morning or the evening adhkar, in order. */
export const adhkarOf = async (which) => (await load()).adhkar.filter((x) => !x.when || x.when === (which === "morning" ? 1 : 2));

/** How many times each was said today: { day, morning: { id: n }, evening: { id: n } }. */
export async function todayCounts() {
  const day = new Date().toDateString();
  const counts = await stored("counts");
  return counts?.day === day ? counts : { day, morning: {}, evening: {} };
}

/**
 * A sunnah of the day: Surah al-Kahf on Friday; from 15:00, tomorrow's fast (Monday, Thursday, the 13th to the 15th),
 * except in Ramadan and on the days when fasting is not allowed.
 */
export function todayNote(now, hijriOffset) {
  if (now.getDay() === 5 && now.getHours() < 18) return "noteKahf";
  if (now.getHours() < 15) return undefined;
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric" }).formatToParts(tomorrow.getTime() + hijriOffset * 86_400_000);
  const [day, month] = ["day", "month"].map((k) => Number(parts.find((p) => p.type === k).value));
  if (month === 9 || (month === 10 && day === 1) || (month === 12 && day >= 10 && day <= 13)) return undefined;
  if (day >= 13 && day <= 15) return "noteWhite";
  return { 1: "noteMonday", 4: "noteThursday" }[tomorrow.getDay()];
}

/** What was typed as { name, url }: "youtube.com" is enough. Undefined for anything that is no web address. */
export function siteOf(address, called = "") {
  const typed = address.trim();
  // "example.com:8080" has a port, not a scheme.
  const text = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(typed) ? typed : `https://${typed}`;
  if (!URL.canParse(text)) return undefined;
  const url = new URL(text);
  const host = url.hostname.replace(/^www\./, "");
  if (!/^https?:$/.test(url.protocol) || !(host.includes(".") || host === "localhost") || /\s/.test(typed)) return undefined;
  const first = host.split(".")[0];
  return { name: called.trim() || first.charAt(0).toUpperCase() + first.slice(1), url: url.href };
}

/** A random item of the pool, leaving out those of its half that came most recently. */
export function choose(pool, recent, random = Math.random) {
  const ids = new Set(pool.map((x) => x.id));
  const skip = new Set(recent.filter((id) => ids.has(id)).slice(0, Math.floor(pool.length / 2)));
  const fresh = pool.filter((x) => !skip.has(x.id));
  return fresh[Math.floor(random() * fresh.length)];
}

/** The next item from the chosen sources, each as likely as the others. Remembered as the last one. */
export async function pickNext(s) {
  const { ayahs, sunnah, adhkar, byId } = await load();
  const hour = new Date().getHours();
  const pools = {
    ayah: ayahs,
    quranDua: ayahs.filter((x) => x.dua),
    sunnahDua: sunnah,
    adhkar: adhkar.filter((x) => !x.listOnly && fitsHour(x, hour)),
    saved: await listOf("saved"),
  };
  const usable = s.sources.filter((k) => pools[k]?.length);
  // 1.0 kept whole texts here: those are dropped.
  const recent = ((await stored("recent")) ?? []).filter((id) => byId.has(id));
  const item = choose(pools[usable[Math.floor(Math.random() * usable.length)]] ?? ayahs, recent);
  await chrome.storage.local.set({ last: item.id, recent: [item.id, ...recent.filter((id) => id !== item.id)].slice(0, 60) });
  return item;
}

// ——— Updates ———

// Chrome looks for a new version every few hours and puts it in place once nothing of the old one is open. A new tab
// left open holds it back: background.js notes the version that waits, and the pages offer to install it at once.

/** 1.3.10 comes after 1.3.9. */
export function isNewer(version, than) {
  const [a, b] = [version, than].map((v) => String(v ?? "").split(".").map(Number));
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return false;
}
/** Shows this button while a new version waits. A tap installs it (install in background.js). */
export async function offerUpdate(button) {
  button.hidden = !isNewer((await chrome.storage.local.get("update")).update, chrome.runtime.getManifest().version);
  button.replaceChildren(`${t("updateReady")} `, Object.assign(document.createElement("b"), { textContent: t("updateNow") }));
  button.onclick = () => chrome.runtime.sendMessage("update");
}

// ——— Words ———

// chrome.i18n only speaks Chrome's own language: the chosen one is read from the same files.
let strings = {};
let loaded;
let arabicNumbers;
export async function setLanguage({ language, numbers }) {
  const lang = language === "auto" ? chrome.i18n.getMessage("lang") : language;
  arabicNumbers = lang === "ar" && numbers === "eastern";
  if (lang !== loaded) strings = await (await fetch(chrome.runtime.getURL(`_locales/${lang}/messages.json`))).json();
  loaded = lang;
  return lang;
}
/** Numbers as the reader wants them: ١٢٣ or 123, however they were written. */
export const digits = (v) =>
  arabicNumbers ? String(v).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
/** In the text of the Quran an ayah's number is in ١٢٣, as in the printed mushaf and on the site, whatever was chosen. */
export const ayahNumber = (v) => String(v).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
export const t = (key, ...args) => digits(strings[key].message.replace(/\$(\d)/g, (_, n) => args[n - 1]));

/** What it is: an ayah, a dua from the Quran or the sunnah, or a dhikr. */
export const labelOf = (x) => t(x.hadith ? "hadith" : x.surah ? (x.dua ? "quranDua" : "ayah") : x.book ? "sunnahDua" : "dhikr");
/** "سورة البقرة · ٢٠١", "صحيح مسلم · ٢٧٢٠", or for a dhikr when it is said. */
export function reference(x) {
  if (x.surah) return `${t("surah", loaded === "ar" ? x.surah : x.latin)} · ${digits(x.a)}`;
  if (x.book) return `${t(x.book)} · ${digits(x.cite)}`;
  return t(["adhkarBoth", "adhkarMorning", "adhkarEvening"][x.when]);
}
/** With what it is, except for a dhikr, whose reference already says it. */
export const titleOf = (x) => (x.surah || x.book ? `${labelOf(x)} · ${reference(x)}` : reference(x));
export function pageOf(x) {
  if (x.surah) return `${SITE}/surah/${x.s}/${x.a}`;
  if (x.book) return `${SITE}/hadith/${x.book}/${x.number}`;
  return `${SITE}/adhkar/${x.when === 2 || (!x.when && new Date().getHours() >= 15) ? "evening" : "morning"}`;
}

/** The item a notification shows, from its id: by now the popup may show another. */
export const itemOf = (notificationId) => itemById(notificationId.split("|")[0]);

const BASIC = { type: "basic", iconUrl: "icons/icon-128.png" };

export async function notifyPrayer(p, s, now = Date.now()) {
  const lang = await setLanguage(s);
  const minutes = Math.round((p.at - now) / MINUTE);
  await chrome.notifications.create(`prayer|${p.name}|${p.at}`, {
    ...BASIC,
    title: minutes > 0 ? t("prayerSoon", t(p.name), digits(minutes)) : t("prayerNow", t(p.name)),
    message: `${cityName(s.place, lang)} · ${digits(p.clock)}`,
    requireInteraction: s.sticky,
    silent: s.silent,
  });
}

/** Stays on screen until it is read or closed: it comes once a day. */
export async function notifyAdhkar(which, s) {
  await setLanguage(s);
  await chrome.notifications.create(`adhkar|${which}|${Date.now()}`, {
    ...BASIC,
    title: t(which === "morning" ? "morningTitle" : "eveningTitle"),
    message: t("adhkarTime"),
    requireInteraction: true,
    silent: s.silent,
  });
}

export async function notify(item, s) {
  await setLanguage(s);
  const saved = ((await stored("saved")) ?? []).includes(item.id);
  // One at a time, each under its own id: reusing one lets the closing of the old notification take the new one with it.
  // Those of a prayer or of the adhkar stay.
  const old = Object.keys(await chrome.notifications.getAll()).filter((id) => !/^(prayer|adhkar)\|/.test(id));
  await Promise.all(old.map((id) => chrome.notifications.clear(id)));
  await chrome.notifications.create(`${item.id}|${Date.now()}`, {
    ...BASIC,
    title: titleOf(item),
    message: item.text,
    buttons: [{ title: t("another") }, { title: t(saved ? "unsave" : "save") }],
    requireInteraction: s.sticky,
    silent: s.silent,
  });
}
