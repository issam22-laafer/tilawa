// Shared by the background worker and the popup: settings, strings, the random choice, the schedule and the notification.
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
  theme: "auto", // "light" | "dark"
  language: "auto", // "ar" | "en" | "fr"
  size: "m", // "s" | "l"
};

/** Stored settings, completed; 1.0 had one `kind` ("ayah", "dua" or "both") where there are now several sources. */
export function withDefaults({ kind, ...stored } = {}) {
  if (kind && !stored.sources) stored.sources = kind === "ayah" ? ["ayah"] : kind === "dua" ? ["quranDua", "sunnahDua", "adhkar"] : DEFAULTS.sources;
  return { ...DEFAULTS, ...stored };
}
export const getSettings = async () => withDefaults((await chrome.storage.local.get("settings")).settings);

/** Saves, and moves the next reminder when what drives it changed. */
export async function saveSettings(patch) {
  const before = await getSettings();
  const next = { ...before, ...patch };
  await chrome.storage.local.set({ settings: next });
  const changed = (...keys) => keys.some((k) => next[k] !== before[k]);
  if (changed("on", "minutes")) await schedule(next);
  else if (changed("quiet", "quietFrom", "quietTo", "pausedUntil")) await schedule(next, { keep: true });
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
}

// ——— What ———

let data;
const load = () =>
  (data ??= fetch(chrome.runtime.getURL("data/items.json"))
    .then((r) => r.json())
    .then(({ ayahs, sunnah, adhkar }) => ({ ayahs, sunnah, adhkar, byId: new Map([...ayahs, ...sunnah, ...adhkar].map((x) => [x.id, x])) })));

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
    adhkar: adhkar.filter((x) => fitsHour(x, hour)),
    saved: await listOf("saved"),
  };
  const usable = s.sources.filter((k) => pools[k]?.length);
  // 1.0 kept whole texts here: those are dropped.
  const recent = ((await stored("recent")) ?? []).filter((id) => byId.has(id));
  const item = choose(pools[usable[Math.floor(Math.random() * usable.length)]] ?? ayahs, recent);
  await chrome.storage.local.set({ last: item.id, recent: [item.id, ...recent.filter((id) => id !== item.id)].slice(0, 60) });
  return item;
}

// ——— Words ———

// chrome.i18n only speaks Chrome's own language: the chosen one is read from the same files.
let strings = {};
let loaded;
export async function setLanguage(choice) {
  const lang = choice === "auto" ? chrome.i18n.getMessage("lang") : choice;
  if (lang !== loaded) strings = await (await fetch(chrome.runtime.getURL(`_locales/${lang}/messages.json`))).json();
  loaded = lang;
  return lang;
}
export const t = (key, arg) => strings[key].message.replace("$1", () => arg);
export const digits = (v) => (loaded === "ar" ? String(v).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(v));

/** What it is: an ayah, a dua from the Quran or the sunnah, or a dhikr. */
export const labelOf = (x) => t(x.surah ? (x.dua ? "quranDua" : "ayah") : x.book ? "sunnahDua" : "dhikr");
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

export async function notify(item, s) {
  await setLanguage(s.language);
  const saved = ((await stored("saved")) ?? []).includes(item.id);
  // One at a time, each under its own id: reusing one lets the closing of the old notification take the new one with it.
  await Promise.all(Object.keys(await chrome.notifications.getAll()).map((id) => chrome.notifications.clear(id)));
  await chrome.notifications.create(`${item.id}|${Date.now()}`, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icons/icon-128.png"),
    title: titleOf(item),
    message: item.text,
    buttons: [{ title: t("another") }, { title: t(saved ? "unsave" : "save") }],
    requireInteraction: s.sticky,
    silent: s.silent,
  });
}
