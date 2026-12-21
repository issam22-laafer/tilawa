// Shared by the background worker and the popup: settings, the random choice, the schedule and the notification.
export const SITE = "https://www.rahiquna.com";
export const ALARM = "reminder";
const NOTIFICATION = "rahiquna";

export const DEFAULTS = {
  on: true,
  kind: "both", // "ayah" | "dua" | "both"
  minutes: 60,
  quiet: true,
  quietFrom: "23:00",
  quietTo: "07:00",
  sticky: false, // keep the notification on screen until it is closed
};

export const getSettings = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get("settings")).settings });

/** Saves, and starts the interval again when what drives it changed. */
export async function saveSettings(patch) {
  const before = await getSettings();
  const next = { ...before, ...patch };
  await chrome.storage.local.set({ settings: next });
  if (next.on !== before.on || next.minutes !== before.minutes) await schedule(next);
  return next;
}

export async function schedule(s) {
  await chrome.alarms.clear(ALARM);
  if (s.on) await chrome.alarms.create(ALARM, { delayInMinutes: s.minutes, periodInMinutes: s.minutes });
}

/** Chrome may drop alarms when it restarts: put a missing one back, leave a running one alone. */
export async function ensureScheduled() {
  const s = await getSettings();
  const alarm = await chrome.alarms.get(ALARM);
  if (s.on ? alarm?.periodInMinutes !== s.minutes : alarm) await schedule(s);
}

const minutesOf = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
/** Inside the quiet hours, which may run past midnight (23:00 → 07:00). */
export function isQuiet(s, at = new Date()) {
  if (!s.quiet || s.quietFrom === s.quietTo) return false;
  const now = at.getHours() * 60 + at.getMinutes();
  const from = minutesOf(s.quietFrom);
  const to = minutesOf(s.quietTo);
  return from < to ? now >= from && now < to : now >= from || now < to;
}

let data;
const load = () => (data ??= fetch(chrome.runtime.getURL("data/items.json")).then((r) => r.json()));

/** Morning adhkar until noon, evening adhkar from mid-afternoon, the others at any time. */
export const fitsHour = (item, hour) => !item.when || (item.when === 1 ? hour >= 4 && hour < 12 : hour >= 15 && hour < 22);

/** A random item of the chosen kind, not one of the last thirty. Remembered, so the popup shows it too. */
export async function pickNext(kind) {
  const { ayahs, duas } = await load();
  const type = kind === "both" ? (Math.random() < 0.5 ? "ayah" : "dua") : kind;
  const hour = new Date().getHours();
  const pool = type === "ayah" ? ayahs : duas.filter((d) => fitsHour(d, hour));
  const { recent = [] } = await chrome.storage.local.get("recent");
  const fresh = pool.filter((x) => !recent.includes(x.text));
  const from = fresh.length ? fresh : pool;
  const item = { ...from[Math.floor(Math.random() * from.length)], type };
  await chrome.storage.local.set({ last: item, recent: [item.text, ...recent].slice(0, 30) });
  return item;
}

export const t = (key, ...args) => chrome.i18n.getMessage(key, args);
export const digits = (v) => (chrome.i18n.getMessage("lang") === "ar" ? String(v).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(v));

/** "سورة البقرة · ٢٠١", or for a dhikr when it is said. */
export const reference = (x) => (x.surah ? `${t("surah", t("lang") === "ar" ? x.surah : x.latin)} · ${digits(x.a)}` : t(x.when === 1 ? "adhkarMorning" : x.when === 2 ? "adhkarEvening" : "adhkarBoth"));
export const pageOf = (x) => SITE + (x.surah ? `/surah/${x.s}/${x.a}` : `/adhkar/${x.when === 2 || (!x.when && new Date().getHours() >= 15) ? "evening" : "morning"}`);

export async function notify(item, sticky) {
  await chrome.notifications.create(NOTIFICATION, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icons/icon-128.png"),
    // The adhkar hold praise as well as duas, so their title is only their name.
    title: item.surah ? `${t(item.type)} · ${reference(item)}` : reference(item),
    message: item.text,
    requireInteraction: sticky,
  });
}
