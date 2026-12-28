/** The rules of the habit tracker, without React or storage (scripts/check-habits.ts runs them in Node). */

export type PresetKey =
  | ("salat" | "rawatib" | "quran" | "memorize" | "morning" | "evening" | "istighfar" | "duha" | "night" | "fasting" | "kahf" | "mulk" | "sadaqah")
  | ("water" | "sport" | "walk" | "book" | "study" | "sleep" | "family");

export interface Habit {
  id: string;
  /** One of the suggestions: its name follows the language, unless `name` replaces it. */
  preset?: PresetKey;
  name?: string;
  /** Weekdays it is for, 0 = Sunday. */
  days: number[];
  /** The weekdays it was for before they were changed, oldest first, each with the last day it was so: the past keeps its own. */
  earlier?: { until: string; days: number[] }[];
  /** "HH:MM" on the device's clock, or null without a reminder. */
  time: string | null;
  /** YYYY-MM-DD */
  created: string;
}

/** Ids of the habits done each day (YYYY-MM-DD, the device's date). */
export type HabitLog = Record<string, string[]>;

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
/** Phones hold a limited number of planned notifications, shared with the adhans. */
export const MAX_HABITS = 20;

export interface Preset {
  key: PresetKey;
  group: "worship" | "daily";
  days: number[];
  /** Suggested time, changed freely in the form; null when it depends on each person's day. */
  time: string | null;
  /** The page of the app where it is done. */
  to?: string;
}
export const PRESETS: Preset[] = [
  { key: "salat", group: "worship", days: EVERY_DAY, time: "22:00", to: "/prayer-times/log" },
  { key: "rawatib", group: "worship", days: EVERY_DAY, time: "21:30", to: "/prayer-times/log" },
  { key: "quran", group: "worship", days: EVERY_DAY, time: "20:30", to: "/continue" },
  { key: "morning", group: "worship", days: EVERY_DAY, time: "07:30", to: "/adhkar/morning" },
  { key: "evening", group: "worship", days: EVERY_DAY, time: "17:30", to: "/adhkar/evening" },
  { key: "memorize", group: "worship", days: EVERY_DAY, time: "18:30", to: "/continue?memo=1" },
  { key: "istighfar", group: "worship", days: EVERY_DAY, time: "13:30", to: "/tasbih" },
  { key: "duha", group: "worship", days: EVERY_DAY, time: "09:30" },
  { key: "night", group: "worship", days: EVERY_DAY, time: "22:30" },
  { key: "mulk", group: "worship", days: EVERY_DAY, time: "22:15", to: "/surah/67" },
  { key: "kahf", group: "worship", days: [5], time: "10:00", to: "/surah/18" },
  { key: "fasting", group: "worship", days: [1, 4], time: null },
  { key: "sadaqah", group: "worship", days: [5], time: "12:00" },
  { key: "water", group: "daily", days: EVERY_DAY, time: "11:00" },
  { key: "sport", group: "daily", days: [1, 3, 6], time: "18:00" },
  { key: "walk", group: "daily", days: EVERY_DAY, time: "19:00" },
  { key: "book", group: "daily", days: EVERY_DAY, time: "21:00" },
  { key: "study", group: "daily", days: EVERY_DAY, time: "16:00" },
  { key: "sleep", group: "daily", days: EVERY_DAY, time: "22:30" },
  { key: "family", group: "daily", days: [0], time: "17:00" },
];
export const presetOf = (h: Pick<Habit, "preset">) => PRESETS.find((p) => p.key === h.preset);

const pad = (v: number) => String(v).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Calendar days are counted in UTC, so a day on which the clocks change is still one day. */
const utc = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
export const shiftDay = (day: string, by: number) => new Date(utc(day) + by * 86_400_000).toISOString().slice(0, 10);
export const weekday = (day: string) => new Date(utc(day)).getUTCDay();

export const isDue = (h: Habit, day: string) => (h.earlier?.find((e) => day <= e.until)?.days ?? h.days).includes(weekday(day));
/** The habit after a change made today: other weekdays count from today on. */
export function edited(was: Habit | undefined, h: Habit, today: string): Habit {
  if (!was) return h;
  const { earlier: _, ...rest } = h;
  const until = shiftDay(today, -1);
  const same = [...was.days].sort().join() === [...h.days].sort().join();
  // Added today, or changed for the second time today: nothing of what it was has been lived.
  const skip = same || until < was.created || was.earlier?.at(-1)?.until === until;
  const earlier = skip ? was.earlier : [...(was.earlier ?? []), { until, days: was.days }];
  return earlier?.length ? { ...rest, earlier } : rest;
}
export const isDone = (log: HabitLog, day: string, id: string) => !!log[day]?.includes(id);

/** Times in a row it was done on its days. Today counts once done, and breaks nothing before the day is over. */
export function streak(h: Habit, log: HabitLog, today: string): number {
  if (!h.days.length) return 0;
  let n = isDue(h, today) && isDone(log, today, h.id) ? 1 : 0;
  for (let day = shiftDay(today, -1); ; day = shiftDay(day, -1)) {
    if (!isDue(h, day)) continue;
    if (!isDone(log, day, h.id)) return n;
    n++;
  }
}

/** The longest such run so far. */
export function best(h: Habit, log: HabitLog, today: string): number {
  const days = Object.keys(log).filter((day) => day <= today && isDone(log, day, h.id)).sort();
  let top = 0;
  let run = 0;
  for (let day = days[0]; day && day <= today; day = shiftDay(day, 1)) {
    if (!isDue(h, day)) continue;
    run = isDone(log, day, h.id) ? run + 1 : 0;
    top = Math.max(top, run);
  }
  return top;
}

/** The habits of a day in the order of the day, those without a time last. Not the days before a habit was added, unless ticked since. */
export const habitsOn = (habits: Habit[], log: HabitLog, day: string) => byTime(habits.filter((h) => isDue(h, day) && (h.created <= day || isDone(log, day, h.id))));
export const byTime = (habits: Habit[]) => [...habits].sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));

/** A month (any day of it) as calendar cells from Monday, as the week runs in Morocco and France; null before the 1st. */
export function monthCells(day: string): (string | null)[] {
  const first = `${day.slice(0, 7)}-01`;
  const cells: (string | null)[] = Array((weekday(first) + 6) % 7).fill(null);
  for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = shiftDay(d, 1)) cells.push(d);
  return cells;
}

/** Percent done over its last 30 days, or since it was added; null in the first week, when it says little. */
export function rate(h: Habit, log: HabitLog, today: string): { percent: number; days: number } | null {
  if (shiftDay(today, -7) < h.created) return null;
  let due = 0;
  let done = 0;
  let days = 0;
  for (let i = 0; i < 30; i++) {
    const day = shiftDay(today, -i);
    if (day < h.created) break;
    days++;
    const ok = isDone(log, day, h.id);
    if (!isDue(h, day) || (i === 0 && !ok)) continue;
    due++;
    if (ok) done++;
  }
  return due ? { percent: Math.round((done / due) * 100), days } : null;
}

export interface Tally {
  done: number;
  due: number;
}
export const percent = (x: Tally) => (x.due ? Math.round((x.done / x.due) * 100) : 0);
/** The statistics of the last `days` days, today last: a column for each `step` days, then each habit and each weekday. What is left of today is not counted as missed. */
export function stats(habits: Habit[], log: HabitLog, today: string, days: number, step: number) {
  const tally = (): Tally => ({ done: 0, due: 0 });
  const columns = Array.from({ length: days / step }, (_, i) => ({ from: shiftDay(today, (i + 1) * step - days - (step - 1)), to: shiftDay(today, (i + 1) * step - days), ...tally() }));
  const byHabit = new Map(habits.map((h) => [h.id, tally()]));
  const byWeekday = EVERY_DAY.map(tally);
  const all = tally();
  let full = 0;
  for (let i = 0; i < days; i++) {
    const day = shiftDay(today, i + 1 - days);
    const list = habitsOn(habits, log, day);
    const done = list.filter((h) => isDone(log, day, h.id));
    if (list.length && done.length === list.length) full++;
    const column = columns[Math.floor(i / step)];
    column.done += done.length;
    column.due += step === 1 || day !== today ? list.length : done.length;
    for (const h of day === today ? done : list) {
      const ok = isDone(log, day, h.id) ? 1 : 0;
      for (const x of [all, byHabit.get(h.id)!, byWeekday[weekday(day)]]) {
        x.due++;
        x.done += ok;
      }
    }
  }
  return { all, full, columns, byHabit, byWeekday };
}

/**
 * The confirmed sunnah prayers of a day (rawatib), in the order of the day: twelve rak'ahs (Tirmidhi 415). On a Friday,
 * four after Jumu'ah (Muslim 881) take the place of those of Dhuhr.
 */
export const RAWATIB = { fajr: 2, dhuhrBefore: 4, dhuhrAfter: 2, jumua: 4, maghrib: 2, isha: 2 } as const;
export type Ratiba = keyof typeof RAWATIB;
export type NafilaKey = Ratiba | "duha" | "night" | "witr";
/** Rak'ahs prayed each day, by prayer. */
export type NawafilLog = Record<string, Partial<Record<NafilaKey, number>>>;

/** Dhuhr rather than Jumu'ah: any other day, and a Friday of someone who doesn't attend it. What was ticked that day tells, else `usual`. */
export function praysDhuhr(log: NawafilLog, day: string, usual: boolean): boolean {
  const d = log[day] ?? {};
  return weekday(day) !== 5 || (!d.jumua && (usual || !!d.dhuhrBefore || !!d.dhuhrAfter));
}
/** The rawatib of a day, with the rak'ahs done and due. */
export function rawatibOn(log: NawafilLog, day: string, usual: boolean) {
  const dhuhr = praysDhuhr(log, day, usual);
  const keys = (Object.keys(RAWATIB) as Ratiba[]).filter((k) => (k === "jumua" ? !dhuhr : dhuhr || !k.startsWith("dhuhr")));
  const sum = (list: Ratiba[]) => list.reduce((n, k) => n + RAWATIB[k], 0);
  return { keys, done: sum(keys.filter((k) => log[day]?.[k])), due: sum(keys) };
}
export const rawatibFull = (log: NawafilLog, day: string, usual: boolean) => {
  const { done, due } = rawatibOn(log, day, usual);
  return done === due;
};
/** Full days in a row; today adds once full, and breaks nothing before it is over. */
export function rawatibStreak(log: NawafilLog, today: string, usual: boolean): number {
  let n = rawatibFull(log, today, usual) ? 1 : 0;
  for (let day = shiftDay(today, -1); rawatibFull(log, day, usual); day = shiftDay(day, -1)) n++;
  return n;
}
export const rakahsOn = (log: NawafilLog, day: string) => Object.values(log[day] ?? {}).reduce((n, v) => n + v, 0);

/** The day with one prayer changed; 0 removes it. */
export function withNafila(log: NawafilLog, day: string, key: NafilaKey, rakahs: number): NawafilLog {
  const { [day]: { [key]: _, ...others } = {}, ...rest } = log;
  const now = rakahs > 0 ? { ...others, [key]: rakahs } : others;
  return Object.keys(now).length ? { ...rest, [day]: now } : rest;
}
/** All the rawatib of the day, or none. */
export const withRawatib = (log: NawafilLog, day: string, on: boolean, usual: boolean) =>
  rawatibOn(log, day, usual).keys.reduce((l, k) => withNafila(l, day, k, on ? RAWATIB[k] : 0), log);

/** Duha and the night are prayed two by two; witr is an odd number. */
export const NAFILA_MAX = { duha: 12, night: 40, witr: 11 };
export function stepNafila(key: keyof typeof NAFILA_MAX, value: number, by: 1 | -1): number {
  const next = key === "witr" && (value === 0 || (value === 1 && by < 0)) ? value + by : value + 2 * by;
  return Math.min(NAFILA_MAX[key], Math.max(0, next));
}
/** What a voluntary prayer ticks in the habits, and whether it is done that day. */
export const presetOfNafila = (key: NafilaKey): PresetKey => (key === "duha" ? "duha" : key === "night" || key === "witr" ? "night" : "rawatib");
export function nafilaDone(log: NawafilLog, day: string, preset: PresetKey, usual: boolean): boolean {
  const d = log[day] ?? {};
  return preset === "rawatib" ? rawatibFull(log, day, usual) : preset === "duha" ? !!d.duha : preset === "night" ? !!(d.night || d.witr) : false;
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** One reminder: this habit, this day, at this time (moved to later in the day, it reminds again). */
export const remindKey = (h: Habit, day: string) => `${day}|${h.id}|${h.time}`;

/** The reminders whose time has come today, for habits still to do; `late`: the device slept or the page was closed then. */
export function dueReminders(habits: Habit[], log: HabitLog, reminded: string[], now: Date): { habit: Habit; late: boolean }[] {
  const day = dayKey(now);
  const min = now.getHours() * 60 + now.getMinutes();
  return habits
    .filter((h) => h.time && isDue(h, day) && !isDone(log, day, h.id) && minutes(h.time) <= min && !reminded.includes(remindKey(h, day)))
    .map((habit) => ({ habit, late: min - minutes(habit.time!) >= 2 }));
}

const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

/** The reminders as repeating calendar events: the phone's calendar rings with the site closed. Clock times without a zone, so they follow the traveller. */
export function habitsIcs(habits: Habit[], opts: { name: (h: Habit) => string; calendar: string; brand: string; domain: string; now: Date }): string {
  const stamp = `${opts.now.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${opts.brand}//Habits//AR`, "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(opts.calendar)}`];
  for (const h of habits) {
    if (!h.time || !h.days.length) continue;
    // The first event must fall on one of its weekdays.
    let first = dayKey(opts.now);
    while (!isDue(h, first)) first = shiftDay(first, 1);
    const title = esc(opts.name(h));
    lines.push(
      "BEGIN:VEVENT",
      `UID:habit-${h.id}@${opts.domain}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${first.replaceAll("-", "")}T${h.time.replace(":", "")}00`,
      "DURATION:PT10M",
      h.days.length === 7 ? "RRULE:FREQ=DAILY" : `RRULE:FREQ=WEEKLY;BYDAY=${[...h.days].sort().map((d) => BYDAY[d]).join(",")}`,
      `SUMMARY:${title}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${title}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
