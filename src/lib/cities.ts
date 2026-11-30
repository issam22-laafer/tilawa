import { getJson } from "./api/http";
import { normalizeArabic } from "./arabic-normalize";

/** Bundled GeoNames city list (public/data/cities.json), lazy-loaded and cached by the service worker. */
export interface City {
  latin: string;
  arabic: string;
  cc: string;
  lat: number;
  lng: number;
  tz: string;
  key: string; // normalised "latin arabic" for matching
}

let loading: Promise<City[]> | null = null;

export function loadCities(): Promise<City[]> {
  loading ??= getJson<{ tz: string[]; cities: [string, string, string, number, number, number][] }>("/data/cities.json")
    .then((d) =>
      d.cities.map(([latin, arabic, cc, lat, lng, t]) => ({
        latin,
        arabic,
        cc,
        lat,
        lng,
        tz: d.tz[t],
        key: ` ${normalizeArabic(latin)} ${normalizeArabic(arabic)} `,
      })),
    )
    .catch((e) => {
      loading = null;
      throw e;
    });
  return loading;
}

/** Word-prefix matches first (e.g. "الدار" → الدار البيضاء), then substring; list is pre-sorted by population. */
export function searchCities(cities: City[], q: string, limit = 8): City[] {
  const nq = normalizeArabic(q);
  if (nq.length < 2) return [];
  const prefix: City[] = [];
  const inner: City[] = [];
  for (const c of cities) {
    if (c.key.includes(` ${nq}`)) prefix.push(c);
    else if (c.key.includes(nq)) inner.push(c);
    if (prefix.length >= limit) break;
  }
  return [...prefix, ...inner].slice(0, limit);
}

/** Great-circle distance in km. */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLng - aLng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export async function nearestCity(lat: number, lng: number): Promise<{ city: City; km: number } | null> {
  const cities = await loadCities();
  let best: City | null = null;
  let bestKm = Infinity;
  for (const c of cities) {
    const km = distanceKm(lat, lng, c.lat, c.lng);
    if (km < bestKm) {
      best = c;
      bestKm = km;
    }
  }
  return best ? { city: best, km: bestKm } : null;
}

const regionNames = new Map<string, Intl.DisplayNames>();
/** Country name from its ISO code, offline via Intl. */
export function countryName(cc: string, lang: string): string {
  let dn = regionNames.get(lang);
  if (!dn) {
    dn = new Intl.DisplayNames([lang], { type: "region" });
    regionNames.set(lang, dn);
  }
  try {
    return dn.of(cc.toUpperCase()) ?? cc;
  } catch {
    return cc;
  }
}

export const cityName = (c: City, lang: string) => (lang === "ar" && c.arabic ? c.arabic : c.latin);
