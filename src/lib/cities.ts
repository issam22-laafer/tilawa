import { getJson } from "./api/http";
import { normalizeArabic } from "./arabic-normalize";
import { distanceKm } from "./geo";

export { distanceKm };

/**
 * The country a place is shown under, from the code its source gives: Jerusalem, Jaffa and Haifa are in Palestine, Laayoune
 * and Dakhla in Morocco. Every city passes here, from the app's list, the internet or an older save.
 */
export const countryCode = (cc: string) => (cc === "EH" ? "MA" : cc === "IL" ? "PS" : cc);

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

/** Other names the well-known ones go by, as people type them. */
const ALSO: Record<string, string> = {
  Makkah: "mecca mecque makka",
  Madinah: "medina medine",
  Marrakesh: "marrakech",
  Fes: "fez",
  Tangier: "tanger",
  Algiers: "alger",
  London: "londres",
  Köln: "cologne",
  Vienna: "wien vienne",
  Brussels: "bruxelles",
  Munich: "munchen",
  Geneva: "geneve",
  Riyadh: "riyad ryad",
  Cairo: "caire kahira",
  "East Jerusalem": "al quds",
  Damascus: "damas",
  Beirut: "beyrouth",
  Lisbon: "lisbonne lisboa",
  Copenhagen: "copenhague",
  Moscow: "moscou",
  Rome: "roma",
};

/** Those with a French name of their own ("Tripoli" and others are written the same). */
const FRENCH: Record<string, string> = {
  Makkah: "La Mecque", Madinah: "Médine", Riyadh: "Riyad", Jeddah: "Djeddah", Cairo: "Le Caire", Alexandria: "Alexandrie", Algiers: "Alger",
  Tangier: "Tanger", Fes: "Fès", Meknes: "Meknès", Marrakesh: "Marrakech", Damascus: "Damas", Aleppo: "Alep", Beirut: "Beyrouth", Baghdad: "Bagdad",
  Basrah: "Bassorah", Mosul: "Mossoul", Muscat: "Mascate", Dubai: "Dubaï", Tehran: "Téhéran", London: "Londres", Brussels: "Bruxelles", Antwerp: "Anvers",
  Geneva: "Genève", Moscow: "Moscou", Vienna: "Vienne", Athens: "Athènes", Lisbon: "Lisbonne", Warsaw: "Varsovie", Copenhagen: "Copenhague",
  Barcelona: "Barcelone", Genoa: "Gênes", Singapore: "Singapour", Beijing: "Pékin", Seoul: "Séoul",
};
export interface CityFile {
  tz: string[];
  cities: [string, string, string, number, number, number][];
}
export const parseCities = (d: CityFile): City[] =>
  d.cities.map(([latin, arabic, cc, lat, lng, t]) => ({
    latin,
    arabic,
    cc: countryCode(cc),
    lat,
    lng,
    tz: d.tz[t],
    key: ` ${normalizeArabic(latin)} ${ALSO[latin] ?? ""} ${normalizeArabic(FRENCH[latin] ?? "")} ${normalizeArabic(arabic)} `,
  }));

let loading: Promise<City[]> | null = null;

export function loadCities(): Promise<City[]> {
  loading ??= getJson<CityFile>("/data/cities.json")
    .then(parseCities)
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
  // Older phones have a longer name for it ("Palestinian Territories").
  if (cc.toUpperCase() === "PS") return lang === "ar" ? "فلسطين" : "Palestine";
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

/** Two towns can share a name (Athens in Greece and in Georgia): only the well-known one has the French one. */
const ABROAD = new Set(["US", "CA", "VE"]);

export const cityName = (c: City, lang: string) => (lang === "ar" && c.arabic ? c.arabic : lang === "fr" && !ABROAD.has(c.cc) ? (FRENCH[c.latin] ?? c.latin) : c.latin);
