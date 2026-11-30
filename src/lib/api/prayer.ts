import { useQuery } from "@tanstack/react-query";
import { methodForCountry, schoolForCountry } from "@/lib/prayer/methods";
import { computeTimings } from "@/lib/prayer/calc";
import type { Place } from "@/features/prayer/locationStore";
import { usePrayerSettings } from "@/features/prayer/prayerStore";

export type PrayerKey = "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
export const SIX: PrayerKey[] = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];

export type TimingsMap = Record<
  PrayerKey | "Imsak" | "Midnight" | "Firstthird" | "Lastthird" | "Sunset",
  string
>;

export interface Timings {
  timings: TimingsMap;
  date: { gregorian: { date: string } };
  meta: { timezone: string; method: { id: number; name: string } };
}

/** Today's date (DD-MM-YYYY) in the place's own timezone, not the browser's. */
export function dateInZone(tz: string, d = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "2-digit", month: "2-digit", year: "numeric" })
    .formatToParts(d)
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  return `${parts.day}-${parts.month}-${parts.year}`;
}

/** Minutes since midnight (with seconds fraction) in a timezone. */
export function minutesInZone(tz: string, d = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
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
    queryKey: ["timings-local", place?.lat, place?.lng, place?.timezone, c.method, c.school, c.tune, c.latitudeRule, date],
    enabled: !!place && !!date,
    networkMode: "always",
    queryFn: (): Timings => ({
      timings: computeTimings(place!.lat, place!.lng, place!.timezone, parseDay(date!), {
        method: c.method,
        school: c.school,
        latitudeRule: c.latitudeRule,
        tune: c.tuneMap,
      }),
      date: { gregorian: { date: date! } },
      meta: { timezone: place!.timezone, method: { id: c.method, name: String(c.method) } },
    }),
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
    queryKey: ["calendar-local", place?.lat, place?.lng, place?.timezone, c.method, c.school, c.tune, c.latitudeRule, year, month],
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
  minutesLeft: number;
  tomorrow: boolean;
}

/** Next of the five prayers (sunrise is not a prayer). After Isha → tomorrow's Fajr (approximated by today's). */
export function nextPrayer(timings: TimingsMap, nowMin: number): NextPrayer {
  const five: PrayerKey[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  for (const k of five) {
    const t = toMinutes(timings[k]);
    if (t > nowMin) return { key: k, minutesLeft: t - nowMin, tomorrow: false };
  }
  return { key: "Fajr", minutesLeft: toMinutes(timings.Fajr) + 1440 - nowMin, tomorrow: true };
}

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

/** Initial great-circle bearing from a point to the Kaaba, degrees clockwise from true north. */
export function qiblaBearing(lat: number, lng: number): number {
  const K = { lat: 21.4225, lng: 39.8262 };
  const φ1 = (lat * Math.PI) / 180;
  const φ2 = (K.lat * Math.PI) / 180;
  const Δλ = ((K.lng - lng) * Math.PI) / 180;
  const y = Math.sin(Δλ);
  const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
