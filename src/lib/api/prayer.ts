import { useQuery } from "@tanstack/react-query";
import { getJson } from "./http";
import { methodForCountry, schoolForCountry } from "@/lib/prayer/methods";
import type { Place } from "@/features/prayer/locationStore";

export type PrayerKey = "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
export const SIX: PrayerKey[] = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];

export interface Timings {
  timings: Record<PrayerKey | "Imsak" | "Midnight" | "Firstthird" | "Lastthird" | "Sunset", string>;
  date: {
    gregorian: { date: string };
    hijri: { day: string; year: string; month: { number: number; en: string; ar: string } };
  };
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

export function useTimings(place: Place | null, date: string | null) {
  const method = methodForCountry(place?.countryCode);
  const school = schoolForCountry(place?.countryCode);
  return useQuery({
    queryKey: ["timings", place?.lat, place?.lng, place?.timezone, method, school, date],
    enabled: !!place && !!date,
    queryFn: ({ signal }) => {
      const p = place!;
      const qs = new URLSearchParams({
        latitude: p.lat.toFixed(4),
        longitude: p.lng.toFixed(4),
        method: String(method),
        school: String(school),
        timezonestring: p.timezone,
      });
      return getJson<{ data: Timings }>(`https://api.aladhan.com/v1/timings/${date}?${qs}`, signal).then((d) => d.data);
    },
    staleTime: 6 * 60 * 60 * 1000,
  });
}

export interface NextPrayer {
  key: PrayerKey;
  minutesLeft: number;
  tomorrow: boolean;
}

/** Next of the five prayers (sunrise is not a prayer). After Isha → tomorrow's Fajr (approximated by today's). */
export function nextPrayer(timings: Timings["timings"], nowMin: number): NextPrayer {
  const five: PrayerKey[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  for (const k of five) {
    const t = toMinutes(timings[k]);
    if (t > nowMin) return { key: k, minutesLeft: t - nowMin, tomorrow: false };
  }
  return { key: "Fajr", minutesLeft: toMinutes(timings.Fajr) + 1440 - nowMin, tomorrow: true };
}
