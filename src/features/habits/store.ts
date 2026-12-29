import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TFunction } from "i18next";
import { logKey, usePrayerLog } from "@/features/prayer/logStore";
import { FIVE, type Prayer5 } from "@/features/prayer/prayerStore";
import { dayKey, dueReminders, edited, nafilaDone, presetOfNafila, remindKey, withNafila, withRawatib, type Habit, type HabitLog, type NafilaKey, type NawafilLog, type PresetKey } from "./logic";

/** The habit tracker, on this device only. Part of the backup, like every "rahiquna-" store. */
interface HabitsState {
  habits: Habit[];
  log: HabitLog;
  /** Voluntary prayers, counted in rak'ahs. The habits "rawatib", "duha" and "night" follow them. */
  nawafil: NawafilLog;
  /** Prays Dhuhr on Fridays, not Jumu'ah. */
  fridayDhuhr: boolean;
  /** Reminders already shown while the site was open (remindKey), so a reload doesn't repeat them. */
  reminded: string[];
  /** Adds it, or replaces the one with the same id. */
  save: (h: Habit) => void;
  remove: (id: string) => void;
  toggle: (day: string, id: string) => void;
  markDone: (day: string, id: string) => void;
  setNafila: (day: string, key: NafilaKey, rakahs: number) => void;
  /** Jumu'ah or Dhuhr on this Friday, and from now on. */
  setFriday: (day: string, dhuhr: boolean) => void;
}

const without = (log: HabitLog, day: string, id: string): HabitLog => {
  const { [day]: ids = [], ...rest } = log;
  const left = ids.filter((x) => x !== id);
  return left.length ? { ...rest, [day]: left } : rest;
};

const withDone = (log: HabitLog, day: string, id: string): HabitLog => (log[day]?.includes(id) ? log : { ...log, [day]: [...(log[day] ?? []), id] });

/** The habits after the day's voluntary prayers changed: ticked when they are done, unticked when they no longer are. */
const follow = (s: Pick<HabitsState, "habits" | "log" | "nawafil" | "fridayDhuhr">, day: string, preset: PresetKey) =>
  s.habits.filter((h) => h.preset === preset).reduce((log, h) => (nafilaDone(s.nawafil, day, preset, s.fridayDhuhr) ? withDone : without)(log, day, h.id), s.log);

/** The day's voluntary prayers after their habit was ticked or unticked. How much was prayed at duha or at night is not known from a tick. */
function nawafilAfter(s: HabitsState, day: string, id: string, on: boolean): NawafilLog {
  const preset = s.habits.find((h) => h.id === id)?.preset;
  if (preset === "rawatib") return withRawatib(s.nawafil, day, on, s.fridayDhuhr);
  if (on) return s.nawafil;
  if (preset === "duha") return withNafila(s.nawafil, day, "duha", 0);
  if (preset === "night") return withNafila(withNafila(s.nawafil, day, "night", 0), day, "witr", 0);
  return s.nawafil;
}
/** What a tap replaced, for as long as the app is open: the same tap taken back brings it back. */
const fardBefore = new Map<string, Prayer5[]>();
const jumuaBefore = new Map<string, Partial<Record<NafilaKey, number>>>();
/** The habit "the five prayers" and the prayer log are one: ticking it logs them all. */
const fardAfter = (s: HabitsState, day: string, id: string, on: boolean) => {
  if (!s.habits.some((h) => h.id === id && h.preset === "salat")) return;
  const { days, set } = usePrayerLog.getState();
  if (on) fardBefore.set(day, days[logKey(day)] ?? []);
  set(day, on ? [...FIVE] : (fardBefore.get(day) ?? []));
  if (!on) fardBefore.delete(day);
};

export const useHabits = create<HabitsState>()(
  persist(
    (set, get) => ({
      habits: [],
      log: {},
      nawafil: {},
      fridayDhuhr: false,
      reminded: [],
      save: (draft) =>
        set((s) => {
          const h = edited(s.habits.find((x) => x.id === draft.id), draft, dayKey(new Date()));
          // A time that has already passed today is meant for the next days.
          const passed = dueReminders([h], {}, [], new Date()).map(() => remindKey(h, dayKey(new Date())));
          return {
            habits: s.habits.some((x) => x.id === h.id) ? s.habits.map((x) => (x.id === h.id ? h : x)) : [...s.habits, h],
            reminded: [...s.reminded, ...passed],
            // Added after the prayers were logged: the days already prayed count for it.
            log: h.preset === "salat" ? Object.entries(usePrayerLog.getState().days).reduce((log, [key, five]) => (five.length === 5 ? withDone(log, logKey(key), h.id) : log), s.log) : h.preset ? Object.keys(s.nawafil).reduce((log, day) => (nafilaDone(s.nawafil, day, h.preset!, s.fridayDhuhr) ? withDone(log, day, h.id) : log), s.log) : s.log,
          };
        }),
      remove: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id), log: Object.keys(s.log).reduce((log, day) => without(log, day, id), s.log) })),
      toggle: (day, id) => {
        if (!get().log[day]?.includes(id)) return get().markDone(day, id);
        fardAfter(get(), day, id, false);
        set((s) => ({ log: without(s.log, day, id), nawafil: nawafilAfter(s, day, id, false) }));
      },
      markDone: (day, id) => {
        if (!get().log[day]?.includes(id)) fardAfter(get(), day, id, true);
        set((s) => (s.log[day]?.includes(id) || !s.habits.some((h) => h.id === id) ? {} : { log: withDone(s.log, day, id), nawafil: nawafilAfter(s, day, id, true) }));
      },
      setNafila: (day, key, rakahs) =>
        set((s) => {
          const nawafil = withNafila(s.nawafil, day, key, rakahs);
          return { nawafil, log: follow({ ...s, nawafil }, day, presetOfNafila(key)) };
        }),
      setFriday: (day, fridayDhuhr) =>
        set((s) => {
          const gone = fridayDhuhr ? (["jumua"] as const) : (["dhuhrBefore", "dhuhrAfter"] as const);
          const back = jumuaBefore.get(`${day} ${fridayDhuhr}`) ?? {};
          jumuaBefore.set(`${day} ${!fridayDhuhr}`, Object.fromEntries(gone.map((k) => [k, s.nawafil[day]?.[k] ?? 0])));
          const cleared = gone.reduce((l, k) => withNafila(l, day, k, 0), s.nawafil);
          const nawafil = (Object.entries(back) as [NafilaKey, number][]).reduce((l, [k, v]) => withNafila(l, day, k, v), cleared);
          return { nawafil, fridayDhuhr, log: follow({ ...s, nawafil, fridayDhuhr }, day, "rawatib") };
        }),
    }),
    { name: "rahiquna-habits", version: 1 },
  ),
);

/** The prayers logged that day. Days on which only the habit was ticked, before the two were one, count as all five. */
export function fardOf(days: Record<string, Prayer5[]>, day: string): Prayer5[] {
  const { habits, log } = useHabits.getState();
  return days[logKey(day)] ?? (habits.some((h) => h.preset === "salat" && log[day]?.includes(h.id)) ? FIVE : []);
}
export function setFard(day: string, prayed: Prayer5[]) {
  usePrayerLog.getState().set(day, prayed);
  const done = prayed.length === 5;
  useHabits.setState((s) => ({ log: s.habits.filter((h) => h.preset === "salat").reduce((log, h) => (done ? withDone : without)(log, day, h.id), s.log) }));
}

export const habitName = (h: Pick<Habit, "name" | "preset">, t: TFunction) => h.name || (h.preset ? t(`habits.preset_${h.preset}`) : "");

/** Something the app sees being finished (the morning adhkar, the day's wird) ticks its habit too. */
export function completePreset(key: PresetKey, day = dayKey(new Date())) {
  const { habits, markDone } = useHabits.getState();
  for (const h of habits) if (h.preset === key) markDone(day, h.id);
}
/** The same, taken back. */
export function uncompletePreset(key: PresetKey, day = dayKey(new Date())) {
  const { habits, log, toggle } = useHabits.getState();
  for (const h of habits) if (h.preset === key && log[day]?.includes(h.id)) toggle(day, h.id);
}

export { useToday } from "@/lib/useToday";
