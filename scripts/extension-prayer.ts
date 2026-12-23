/** What the Chrome extension takes from the site for prayer times; bundled into extension/prayer.js by build-extension.mjs. */
import { computeTimings, dayInZone, liveZone } from "../src/lib/prayer/calc";
import { METHOD_NAMES_EN, methodForCountry, methodName, schoolForCountry } from "../src/lib/prayer/methods";

export { cityName, countryName, parseCities, searchCities } from "../src/lib/cities";
export { dayInZone, methodName };
export const METHODS = Object.keys(METHOD_NAMES_EN).map(Number);

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const SHOWN = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

interface Place { cc: string; lat: number; lng: number; tz: string }
interface Options { place: Place; method: "auto" | number; school: "auto" | 0 | 1 }

export const methodOf = (o: Options) => (o.method === "auto" ? methodForCountry(o.place.cc) : o.method);

/** The instant of a wall clock in a timezone. */
function instant(tz: string, wall: number) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: liveZone(tz), year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" });
  const offset = (ms: number) => {
    const p = Object.fromEntries(f.formatToParts(ms).map((x) => [x.type, Number(x.value)]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms;
  };
  return wall - offset(wall - offset(wall));
}

/** The day's times at the place (`plus` days from the one `now` falls in there): name, "HH:mm" and instant. */
export function timesOn(o: Options, now: number, plus = 0) {
  const { place } = o;
  const today = dayInZone(place.tz, new Date(now));
  const date = new Date(Date.UTC(today.y, today.m - 1, today.d + plus));
  const day = { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
  const t = computeTimings(place.lat, place.lng, place.tz, day, { method: methodOf(o), school: o.school === "auto" ? schoolForCountry(place.cc) : o.school, latitudeRule: null, tune: {} });
  return SHOWN.map((name) => {
    const [h, m] = t[name].split(":").map(Number);
    // In northern summers Isha can fall after midnight.
    const late = name === "Isha" && t.Isha < t.Maghrib ? 1 : 0;
    return { name, clock: t[name], at: instant(place.tz, Date.UTC(day.y, day.m - 1, day.d + late, h, m)) };
  }).filter((p) => Number.isFinite(p.at));
}
