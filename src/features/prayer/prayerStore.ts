import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Prayer5 = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
export const FIVE: Prayer5[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

interface PrayerSettings {
  method: number | null; // null = automatic from country
  school: 0 | 1 | null; // null = automatic
  latitudeRule: 1 | 2 | 3 | null; // Aladhan latitudeAdjustmentMethod; null = API default
  tune: Record<Prayer5 | "Sunrise", number>; // minutes
  hijriOffset: number; // -2..2 days
  adhan: {
    enabled: Record<Prayer5, boolean>;
    /** Notification without the adhan sound (absent on older saves = sound). */
    silent?: Partial<Record<Prayer5, boolean>>;
    /** An id from adhans.ts, or "none" for a notification only. */
    sound: string;
    /** Fajr's own voice (e.g. with at-tathwib); absent = the same as the others. */
    fajrSound?: string;
    remindBefore: number; // minutes, 0 = off
    /** Remind the morning adhkar after Fajr and the evening adhkar after Asr. */
    adhkarReminders?: boolean;
    /** Minutes to the next prayer on the app icon (installed app, last hour only). */
    badge?: boolean;
  };
  /** Keys like "2026-11-30|Dhuhr|adhan" already fired, so a reload doesn't repeat them. */
  fired: string[];
  set: (p: Partial<Omit<PrayerSettings, "set">>) => void;
}

export type AdhanMode = "sound" | "silent" | "off";
export function adhanMode(adhan: PrayerSettings["adhan"], k: Prayer5): AdhanMode {
  return !adhan.enabled[k] ? "off" : adhan.silent?.[k] ? "silent" : "sound";
}

export const usePrayerSettings = create<PrayerSettings>()(
  persist(
    (set) => ({
      method: null,
      school: null,
      latitudeRule: null,
      tune: { Fajr: 0, Sunrise: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 },
      hijriOffset: 0,
      adhan: {
        enabled: { Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false },
        sound: "adhan-1",
        remindBefore: 0,
      },
      fired: [],
      set: (p) => set(p),
    }),
    { name: "rahiquna-prayer", version: 1 },
  ),
);
