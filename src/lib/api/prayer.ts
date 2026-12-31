import { useQuery } from "@tanstack/react-query";
import { methodForCountry, schoolForCountry } from "@/lib/prayer/methods";
import { computeDay, computeTimings, liveZone } from "@/lib/prayer/calc";
import type { Place } from "@/features/prayer/locationStore";
import { usePrayerSettings } from "@/features/prayer/prayerStore";

export type PrayerKey = "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
export const SIX: PrayerKey[] = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
const FIVE = SIX.filter((k) => k !== "Sunrise");

export type TimingsMap = Record<
  PrayerKey | "Imsak" | "Midnight" | "Firstthird" | "Lastthird" | "Sunset",
  string
>;

/** One prayer with its instant; `day`: -1 yesterday's, 0 today's, 1 tomorrow's. */
export interface Moment {
  key: PrayerKey;
  day: number;
  at: number;
  time: string;
}

export interface Timings {
  timings: TimingsMap;
  /** The five prayers of yesterday, today and tomorrow, in order. */
  around: Moment[];
  date: { gregorian: { date: string } };
  meta: { timezone: string; method: { id: number; name: string } };
}

/** Today's date (DD-MM-YYYY) in the place's own timezone, not the browser's. */
export function dateInZone(tz: string, d = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: liveZone(tz), day: "2-digit", month: "2-digit", year: "numeric" })
    .formatToParts(d)
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  return `${parts.day}-${parts.month}-${parts.year}`;
}

/** Minutes since midnight (with seconds fraction) in a timezone. */
export function minutesInZone(tz: string, d = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: liveZone(tz),
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(d)
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  return Number(parts.hour) * 60 + Number(parts.minute) + Number(parts.second) / 60;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

/** A time of the day in minutes, past 24 h for a Maghrib or an Isha that comes after midnight (far north in summer). */
export function dayMinutes(timings: TimingsMap, k: PrayerKey): number {
  const m = toMinutes(timings[k]);
  return (k === "Maghrib" || k === "Isha") && m < toMinutes(timings.Dhuhr) ? m + 1440 : m;
}

/** The five prayers of a day and of those on both sides of it. */
export function momentsAround(day: { y: number; m: number; d: number }, compute: (day: { y: number; m: number; d: number }) => ReturnType<typeof computeDay>): Moment[] {
  return [-1, 0, 1].flatMap((i) => {
    const u = new Date(Date.UTC(day.y, day.m - 1, day.d + i));
    const x = compute({ y: u.getUTCFullYear(), m: u.getUTCMonth() + 1, d: u.getUTCDate() });
    return FIVE.map((key) => ({ key, day: i, at: x.at[key], time: x.timings[key] }));
  });
}

/** Effective calculation parameters: the user's overrides, else defaults for the place's country. */
export function useCalcParams(place: Place | null) {
  const s = usePrayerSettings();
  const method = s.method ?? methodForCountry(place?.countryCode);
  const school = s.school ?? schoolForCountry(place?.countryCode);
  const t = s.tune;
  // Aladhan order: Imsak,Fajr,Sunrise,Dhuhr,Asr,Maghrib,Sunset,Isha,Midnight
  const tune = [0, t.Fajr, t.Sunrise, t.Dhuhr, t.Asr, t.Maghrib, 0, t.Isha, 0].join(",");
  return { method, school, tune, tuneMap: t, latitudeRule: s.latitudeRule, auto: s.method == null };
}

const parseDay = (ddmmyyyy: string) => {
  const [d, m, y] = ddmmyyyy.split("-").map(Number);
  return { y, m, d };
};

/** Today's times, computed on the device (adhan-js) — no network, any date. */
export function useTimings(place: Place | null, date: string | null) {
  const c = useCalcParams(place);
  return useQuery({
    // New key: copies saved under "timings-local" by older builds have no `around` and crashed the prayer page.
    queryKey: ["timings-day", place?.lat, place?.lng, place?.timezone, c.method, c.school, c.tune, c.latitudeRule, date],
    enabled: !!place && !!date,
    networkMode: "always",
    queryFn: (): Timings => {
      const compute = (day: { y: number; m: number; d: number }) =>
        computeDay(place!.lat, place!.lng, place!.timezone, day, { method: c.method, school: c.school, latitudeRule: c.latitudeRule, tune: c.tuneMap });
      return {
        timings: compute(parseDay(date!)).timings,
        around: momentsAround(parseDay(date!), compute),
        date: { gregorian: { date: date! } },
        meta: { timezone: place!.timezone, method: { id: c.method, name: String(c.method) } },
      };
    },
    staleTime: Infinity,
  });
}

export interface CalendarDay {
  timings: TimingsMap;
  date: { gregorian: { date: string; day: string } };
}

/** A whole month, computed on the device. */
export function useCalendar(place: Place | null, year: number, month: number) {
  const c = useCalcParams(place);
  return useQuery({
    queryKey: ["calendar-day", place?.lat, place?.lng, place?.timezone, c.method, c.school, c.tune, c.latitudeRule, year, month],
    enabled: !!place,
    networkMode: "always",
    queryFn: (): CalendarDay[] => {
      const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
      return Array.from({ length: days }, (_, i) => {
        const d = i + 1;
        const dd = String(d).padStart(2, "0");
        const mm = String(month).padStart(2, "0");
        return {
          timings: computeTimings(place!.lat, place!.lng, place!.timezone, { y: year, m: month, d }, {
            method: c.method,
            school: c.school,
            latitudeRule: c.latitudeRule,
            tune: c.tuneMap,
          }),
          date: { gregorian: { date: `${dd}-${mm}-${year}`, day: dd } },
        };
      });
    },
    staleTime: Infinity,
  });
}

export interface NextPrayer {
  key: PrayerKey;
  /** Its own time, which after Isha is tomorrow's Fajr. */
  time: string;
  at: number;
  minutesLeft: number;
  tomorrow: boolean;
  /** The one before it. */
  prev: Moment;
}

/** Next of the five prayers (sunrise is not a prayer): tomorrow's Fajr after Isha, or yesterday's Isha still to come after midnight. */
export function nextPrayer(around: Moment[], now = Date.now()): NextPrayer {
  const i = Math.max(1, around.findIndex((x) => x.at > now));
  const { key, time, at, day } = around[i];
  return { key, time, at, minutesLeft: Math.max(0, (at - now) / 60_000), tomorrow: day === 1, prev: around[i - 1] };
}

/** Whether the last adhan was less than half an hour ago: later, the time since it is no longer shown. */
export const justCalled = (next: NextPrayer, now = Date.now()) => now - next.prev.at < 30 * 60_000;

/** Umm al-Qura Hijri date for a DD-MM-YYYY day, shifted by the user's ±days adjustment. */
export function hijriDate(ddmmyyyy: string, offset: number, lang: string, digits: "arab" | "latn"): string {
  const [d, m, y] = ddmmyyyy.split("-").map(Number);
  const when = Date.UTC(y, m - 1, d) + offset * 86_400_000;
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr" : "en";
  try {
    return new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
      numberingSystem: digits,
    }).format(when);
  } catch {
    return "";
  }
}

export { qiblaBearing } from "@/lib/geo";
