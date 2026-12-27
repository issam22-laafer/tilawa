import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TFunction } from "i18next";
import { dayKey, dueReminders, remindKey, type Habit, type HabitLog, type PresetKey } from "./logic";

/** The habit tracker, on this device only. Part of the backup, like every "rahiquna-" store. */
interface HabitsState {
  habits: Habit[];
  log: HabitLog;
  /** Reminders already shown while the site was open (remindKey), so a reload doesn't repeat them. */
  reminded: string[];
  /** Adds it, or replaces the one with the same id. */
  save: (h: Habit) => void;
  remove: (id: string) => void;
  toggle: (day: string, id: string) => void;
  markDone: (day: string, id: string) => void;
}

const without = (log: HabitLog, day: string, id: string): HabitLog => {
  const { [day]: ids = [], ...rest } = log;
  const left = ids.filter((x) => x !== id);
  return left.length ? { ...rest, [day]: left } : rest;
};

export const useHabits = create<HabitsState>()(
  persist(
    (set, get) => ({
      habits: [],
      log: {},
      reminded: [],
      save: (h) =>
        set((s) => {
          // A time that has already passed today is meant for the next days.
          const passed = dueReminders([h], {}, [], new Date()).map(() => remindKey(h, dayKey(new Date())));
          return {
            habits: s.habits.some((x) => x.id === h.id) ? s.habits.map((x) => (x.id === h.id ? h : x)) : [...s.habits, h],
            reminded: [...s.reminded, ...passed],
          };
        }),
      remove: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id), log: Object.keys(s.log).reduce((log, day) => without(log, day, id), s.log) })),
      toggle: (day, id) => (get().log[day]?.includes(id) ? set((s) => ({ log: without(s.log, day, id) })) : get().markDone(day, id)),
      markDone: (day, id) =>
        set((s) => (s.log[day]?.includes(id) || !s.habits.some((h) => h.id === id) ? {} : { log: { ...s.log, [day]: [...(s.log[day] ?? []), id] } })),
    }),
    { name: "rahiquna-habits", version: 1 },
  ),
);

export const habitName = (h: Pick<Habit, "name" | "preset">, t: TFunction) => h.name || (h.preset ? t(`habits.preset_${h.preset}`) : "");

/** Something the app sees being finished (the morning adhkar, the day's wird) ticks its habit too. */
export function completePreset(key: PresetKey) {
  const { habits, markDone } = useHabits.getState();
  for (const h of habits) if (h.preset === key) markDone(dayKey(new Date()), h.id);
}

/** Today's date, still right on a page left open past midnight. */
export function useToday() {
  const [day, setDay] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const check = () => setDay(dayKey(new Date()));
    const timer = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return day;
}
