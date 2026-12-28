import data from "@/data/prayer/cities.json";
import type { CalendarDay } from "@/lib/api/prayer";
import type { Lang } from "@/features/settings/store";
import { distanceKm } from "@/lib/geo";
import { computeDay, ddmmyyyy, type TimingsMap } from "@/lib/prayer/calc";
import { methodForCountry, schoolForCountry } from "@/lib/prayer/methods";

/** Cities with a page of their own at /prayer-times/{slug}. scripts/seo-pages.mjs builds the same pages for crawlers. */
export interface PageCity {
  slug: string;
  ar: string;
  en: string;
  fr: string;
  cc: string;
  lat: number;
  lng: number;
  tz: string;
}

export const PAGE_CITIES: PageCity[] = data;
export const pageCity = (slug?: string) => PAGE_CITIES.find((c) => c.slug === slug);
export const pageCityName = (c: PageCity, lang: Lang) => c[lang];

/** A day's times by the city's standard method: a public page shows the same times to everyone, whatever their settings. */
export const cityTimings = (c: PageCity, day: { y: number; m: number; d: number }): TimingsMap => cityDay(c, day).timings;
export function cityDay(c: PageCity, day: { y: number; m: number; d: number }) {
  return computeDay(c.lat, c.lng, c.tz, day, { method: methodForCountry(c.cc), school: schoolForCountry(c.cc), latitudeRule: null, tune: {} });
}

export function cityMonth(c: PageCity, y: number, m: number): CalendarDay[] {
  return Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => {
    const day = { y, m, d: i + 1 };
    return { timings: cityTimings(c, day), date: { gregorian: { date: ddmmyyyy(day), day: String(i + 1).padStart(2, "0") } } };
  });
}

/** The first day of each of the next twelve months, starting with this one. */
export function cityYear(c: PageCity, y: number, m: number) {
  return Array.from({ length: 12 }, (_, i) => {
    const day = { y: y + Math.floor((m - 1 + i) / 12), m: ((m - 1 + i) % 12) + 1, d: 1 };
    return { ...day, timings: cityTimings(c, day) };
  });
}

export const nearbyCities = (c: PageCity, count = 6) =>
  PAGE_CITIES.filter((x) => x !== c)
    .sort((a, b) => distanceKm(c.lat, c.lng, a.lat, a.lng) - distanceKm(c.lat, c.lng, b.lat, b.lng))
    .slice(0, count);
