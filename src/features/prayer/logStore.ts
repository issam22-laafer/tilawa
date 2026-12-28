import { create } from "zustand";
import { persist } from "zustand/middleware";
import { FIVE, type Prayer5 } from "./prayerStore";

/**
 * The prayer log, on this device only: which of the five were prayed each day (keyed DD-MM-YYYY, like the
 * timings), and the missed prayers still to make up (qada), counted per prayer.
 */
interface PrayerLogState {
  days: Record<string, Prayer5[]>;
  qada: Record<Prayer5, number>;
  /** `day` as YYYY-MM-DD. The habits follow it: use setFard (features/habits/store). */
  set: (day: string, prayed: Prayer5[]) => void;
  addQada: (k: Prayer5, delta: number) => void;
}

/** YYYY-MM-DD to DD-MM-YYYY, and back. */
export const logKey = (day: string) => day.split("-").reverse().join("-");
const zero = () => Object.fromEntries(FIVE.map((k) => [k, 0])) as Record<Prayer5, number>;

export const usePrayerLog = create<PrayerLogState>()(
  persist(
    (set) => ({
      days: {},
      qada: zero(),
      set: (day, prayed) => set((s) => ({ days: { ...s.days, [logKey(day)]: prayed } })),
      addQada: (k, delta) => set((s) => ({ qada: { ...s.qada, [k]: Math.max(0, (s.qada[k] ?? 0) + delta) } })),
    }),
    { name: "rahiquna-prayer-log", version: 1 },
  ),
);

/** Days in a row, ending today (or yesterday while today isn't complete yet), with all five prayed. */
export function fullDaysStreak(days: Record<string, Prayer5[]>, keys: string[]) {
  // keys: newest first, today at [0].
  let i = (days[keys[0]]?.length ?? 0) === 5 ? 0 : 1;
  let n = 0;
  for (; i < keys.length; i++) {
    if ((days[keys[i]]?.length ?? 0) === 5) n++;
    else break;
  }
  return n;
}
