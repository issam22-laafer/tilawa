import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes, SunnahTimes } from "adhan";

/**
 * Prayer times computed on the device with adhan-js (no network).
 */

export type TimingsMap = Record<"Imsak" | "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Sunset" | "Maghrib" | "Isha" | "Midnight" | "Firstthird" | "Lastthird", string>;

function other(fajr: number, isha: number, extra: Partial<CalculationParameters> = {}) {
  const p = CalculationMethod.Other();
  p.fajrAngle = fajr;
  p.ishaAngle = isha;
  return Object.assign(p, extra);
}

/** Angles with the minutes the authority adds in its own timetable. */
function official(fajr: number, isha: number, minutes: Partial<CalculationParameters["methodAdjustments"]> = {}, extra: Partial<CalculationParameters> = {}) {
  const p = other(fajr, isha, extra);
  p.methodAdjustments = { ...p.methodAdjustments, ...minutes };
  return p;
}
/** Mosques in France add 5 minutes to Dhuhr and 3 to Maghrib. */
const FRANCE = { dhuhr: 5, maghrib: 3 };

/**
 * Method id → adhan-js parameters. Up to 23 the ids are Aladhan's; from 24 they are our own, for authorities it doesn't have.
 * Where a country's own timetable differs from Aladhan's figures the timetable wins: scripts/check-times.ts has the published
 * days, and the minutes also follow two studies of the official calendars (mihrabhub/prayer-calibration, QuranGallery/prayer-times).
 */
export function methodParams(id: number): CalculationParameters {
  switch (id) {
    case 0: return other(16, 14, { maghribAngle: 4 }); // Jafari
    case 1: return CalculationMethod.Karachi();
    case 2: return CalculationMethod.NorthAmerica();
    case 4: return CalculationMethod.UmmAlQura();
    case 5: return CalculationMethod.Egyptian();
    case 7: return CalculationMethod.Tehran();
    case 8: return other(19.5, 0, { ishaInterval: 90 }); // Gulf region
    case 9: return CalculationMethod.Kuwait();
    case 10: return official(18, 0, { fajr: -1, dhuhr: 1, asr: 1, maghrib: 2, isha: 2 }, { ishaInterval: 90 });
    case 11: return CalculationMethod.Singapore();
    // France: mosques there add 5 minutes to Dhuhr and 3 to Maghrib, which Aladhan leaves out.
    case 12: return official(12, 12, FRANCE); // Musulmans de France (ex-UOIF)
    case 24: { // Grande Mosquée de Paris: Fajr by the seasonal curve of the Moonsighting Committee, Isha 90 minutes after sunset
      const p = CalculationMethod.MoonsightingCommittee();
      p.methodAdjustments = { ...p.methodAdjustments, ...FRANCE };
      return p;
    }
    case 25: return official(15, 15, FRANCE);
    case 13: return CalculationMethod.Turkey();
    case 14: return official(18, 15, { sunrise: -5, dhuhr: 5, maghrib: 5 }); // Russia
    case 15: return CalculationMethod.MoonsightingCommittee();
    case 16: return CalculationMethod.Dubai();
    case 17: return official(18, 18, { fajr: 2, sunrise: -1, dhuhr: 3, asr: 2, maghrib: 2, isha: 2 }); // JAKIM: Fajr 18° since 2020, 20° before
    case 18: return official(18, 18, { dhuhr: 7, maghrib: 3 }); // Tunisia
    case 19: return official(18, 17, { fajr: 1, dhuhr: 1, asr: 1, maghrib: 4 }); // Algeria
    case 20: return official(20, 18, { fajr: 2, sunrise: -3, dhuhr: 3, asr: 2, maghrib: 3, isha: 3 }); // KEMENAG
    case 21: {
      // Morocco (Ministry of Habous): 19° / 17°, Dhuhr and Maghrib +5 min. Checked against Aladhan
      // method 21 by scripts/check-morocco-method.ts.
      const p = other(19, 17);
      p.methodAdjustments = { ...p.methodAdjustments, dhuhr: 5, maghrib: 5 };
      return p;
    }
    case 22: { // Portugal: Dhuhr +5 min, Maghrib +3 min, Isha 77 min after Maghrib (adhan-js counts it from sunset)
      const p = other(18, 0, { ishaInterval: 77 });
      p.methodAdjustments = { ...p.methodAdjustments, dhuhr: 5, maghrib: 3, isha: 3 };
      return p;
    }
    case 23: { // Jordan: Maghrib +5 min
      const p = other(18, 18);
      p.methodAdjustments = { ...p.methodAdjustments, maghrib: 5 };
      return p;
    }
    case 26: return official(18, 18, { dhuhr: 5, asr: 5, maghrib: 5 }); // Oman
    case 27: return official(18, 18, { dhuhr: 1 }); // Bahrain
    case 28: return official(18, 18, { sunrise: -3, maghrib: 6 }); // Palestine: the horizon of Jerusalem's hills
    case 29: return official(18, 17, { dhuhr: 1, maghrib: 2 }); // Syria
    case 30: return official(19.7, 17.5, { maghrib: 4 }); // Lebanon
    case 31: return official(18, 18, { fajr: -2, sunrise: -1, dhuhr: 3, maghrib: 3, isha: 1 }); // Libya
    case 32: return official(15, 15, { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 }); // Kazakhstan; two more from 48° north, in computeDay
    case 33: return official(18, 16, { asr: 2, maghrib: 7 }); // Kyrgyzstan
    case 34: return official(15.6, 15.1, { dhuhr: 5, maghrib: 4 }); // Uzbekistan
    case 35: return official(18, 16, { sunrise: -6, dhuhr: 1, maghrib: 6 }); // Bosnia and Herzegovina
    case 36: return official(16, 15, { fajr: 1 }, { maghribAngle: 3.5 }); // Azerbaijan
    case 37: return official(20, 18, { dhuhr: 1 }); // Brunei
    case 3:
    default:
      return CalculationMethod.MuslimWorldLeague();
  }
}

/* ---- Asr as Aladhan computes it (PrayTimes algorithm) ----
 * adhan-js evaluates the sun's declination at the Asr instant; Aladhan/PrayTimes evaluates it at 13:00
 * (one iteration). That differs by up to ~2 min around the equinoxes, so Asr follows PrayTimes here to
 * match official tables built on Aladhan. Formulas: praytimes.org (H. Zarrabi-Zadeh). */
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const fix = (a: number, b: number) => ((a % b) + b) % b;

function julian(y: number, m: number, d: number) {
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sunPosition(jd: number) {
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * D, 360);
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g)), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15;
  return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - fix(RA, 24) };
}

/** Asr instant (UTC ms) for a date at a place; factor 1 = Shafi'i/majority, 2 = Hanafi. */
function praytimesAsr(lat: number, lng: number, day: { y: number; m: number; d: number }, factor: number): number {
  const jDate = julian(day.y, day.m, day.d) - lng / (15 * 24);
  const { decl, eqt } = sunPosition(jDate + 13 / 24);
  const midDay = fix(12 - eqt, 24);
  const angle = -deg(Math.atan(1 / (factor + Math.tan(rad(Math.abs(lat - decl))))));
  const T = deg(Math.acos((-Math.sin(rad(angle)) - Math.sin(rad(decl)) * Math.sin(rad(lat))) / (Math.cos(rad(decl)) * Math.cos(rad(lat))))) / 15;
  return Date.UTC(day.y, day.m - 1, day.d) + (midDay + T - lng / 15) * 3_600_000;
}

/** Umm al-Qura gives Isha 90 minutes after Maghrib, 120 in Ramadan. */
const hijriMonth = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric", timeZone: "UTC" });
const inRamadan = (day: { y: number; m: number; d: number }) => parseInt(hijriMonth.format(Date.UTC(day.y, day.m - 1, day.d))) === 9;

const roundToMinute = (ms: number) => Math.round(ms / 60_000) * 60_000;

export interface CalcOptions {
  method: number;
  school: 0 | 1;
  latitudeRule: 1 | 2 | 3 | null;
  tune: Partial<Record<"Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha", number>>;
}

const pad = (n: number) => String(n).padStart(2, "0");

const MOROCCO = new Set(["Africa/Casablanca", "Africa/El_Aaiun"]);
let moroccoStale: boolean | undefined;
/**
 * The timezone to read a place's clock in. Morocco left GMT+1 for GMT all year on 2026-09-20; a phone (or a build server)
 * whose timezone data predates that (before tzdata 2026c) would show every prayer an hour late, so there it reads as UTC. The probe
 * is a past date, so up-to-date data is always used as is, later changes included.
 */
export function liveZone(tz: string): string {
  if (!MOROCCO.has(tz)) return tz;
  moroccoStale ??= new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(Date.UTC(2026, 9, 15, 12)) !== "12";
  return moroccoStale ? "UTC" : tz;
}

/** HH:mm of an instant, in the place's own timezone. */
export function clockIn(tz: string, d: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: liveZone(tz), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("hour")}:${get("minute")}`;
}

export type DayKey = "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

/** Times for a calendar day at a place, as its clock shows them. */
export const computeTimings = (lat: number, lng: number, tz: string, day: { y: number; m: number; d: number }, o: CalcOptions): TimingsMap => computeDay(lat, lng, tz, day, o).timings;

/**
 * The same with the instants (`at`, epoch ms): far north in summer Maghrib and Isha come after midnight, which a clock time
 * alone doesn't say. `day` is the local date at the place (Y, M 1-12, D).
 * adhan-js reads the day from a Date's local fields, so a local-midnight Date carries it safely.
 */
export function computeDay(lat: number, lng: number, tz: string, day: { y: number; m: number; d: number }, o: CalcOptions): { timings: TimingsMap; at: Record<DayKey, number> } {
  const params = methodParams(o.method);
  if (o.method === 4 && inRamadan(day)) params.ishaInterval = 120;
  if (o.method === 32 && lat >= 48) {
    const a = params.methodAdjustments;
    params.methodAdjustments = { ...a, sunrise: a.sunrise - 2, dhuhr: a.dhuhr + 2, asr: a.asr + 2, maghrib: a.maghrib + 2 };
  }
  params.madhab = o.school === 1 ? Madhab.Hanafi : Madhab.Shafi;
  // By itself: in proportion to the angle, Aladhan's own rule. (adhan-js would take a seventh of the night north of 48°: Fajr
  // up to an hour late there, Isha as much too early.)
  if (o.latitudeRule === 1) params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  else if (o.latitudeRule === 2) params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  // Musulmans de France: the true 12°, which the sun reaches every night south of 54°; the rule would cut 10 minutes off in June.
  else if (o.method === 12 && o.latitudeRule === null && Math.abs(lat) < 54) params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  else params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  params.adjustments = {
    fajr: o.tune.Fajr ?? 0,
    sunrise: o.tune.Sunrise ?? 0,
    dhuhr: o.tune.Dhuhr ?? 0,
    asr: o.tune.Asr ?? 0,
    maghrib: o.tune.Maghrib ?? 0,
    isha: o.tune.Isha ?? 0,
  };
  const date = new Date(day.y, day.m - 1, day.d);
  const coords = new Coordinates(lat, lng);
  let pt = new PrayerTimes(coords, date, params);
  // Beyond the polar circle a day without sunrise or sunset: the times of the nearest day that has both.
  const polar = [pt.fajr, pt.sunrise, pt.dhuhr, pt.sunset, pt.maghrib, pt.isha].some((d) => Number.isNaN(d.getTime()));
  if (polar) {
    params.polarCircleResolution = PolarCircleResolution.AqrabYaum;
    pt = new PrayerTimes(coords, date, params);
  }
  // Dubai: adhan-js has 3 minutes for Asr, the official timetable 1.
  const extra = (o.method === 16 ? 1 : params.methodAdjustments.asr) + (o.tune.Asr ?? 0);
  const praytimes = roundToMinute(praytimesAsr(lat, lng, day, o.school === 1 ? 2 : 1) + extra * 60_000);
  let asr = polar || Number.isNaN(praytimes) ? pt.asr : new Date(praytimes);
  // A sun that barely rises: no shadow to measure, halfway to sunset.
  if (!(asr > pt.dhuhr && asr < pt.maghrib)) asr = new Date(roundToMinute((pt.dhuhr.getTime() + pt.maghrib.getTime()) / 2));
  // Grande Mosquée de Paris: Isha 90 minutes after sunset, all year.
  const isha = o.method === 24 && !polar ? new Date(roundToMinute(pt.sunset.getTime() + (90 + (o.tune.Isha ?? 0)) * 60_000)) : pt.isha;
  const sunnah = new SunnahTimes(pt);
  const night = pt.fajr.getTime() + 86_400_000 - pt.sunset.getTime(); // sunset → next fajr (approx.)
  const c = (d: Date) => clockIn(tz, d);
  const timings = {
    Imsak: c(new Date(pt.fajr.getTime() - 10 * 60_000)),
    Fajr: c(pt.fajr),
    Sunrise: c(pt.sunrise),
    Dhuhr: c(pt.dhuhr),
    Asr: c(asr),
    Sunset: c(pt.sunset),
    Maghrib: c(pt.maghrib),
    Isha: c(isha),
    Midnight: c(sunnah.middleOfTheNight),
    Firstthird: c(new Date(pt.sunset.getTime() + night / 3)),
    Lastthird: c(sunnah.lastThirdOfTheNight),
  };
  return {
    timings,
    at: { Fajr: pt.fajr.getTime(), Sunrise: pt.sunrise.getTime(), Dhuhr: pt.dhuhr.getTime(), Asr: asr.getTime(), Maghrib: pt.maghrib.getTime(), Isha: isha.getTime() },
  };
}

/** Today's Y/M/D at a place (not the browser's timezone). */
export function dayInZone(tz: string, at = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: liveZone(tz), year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

export const ddmmyyyy = (x: { y: number; m: number; d: number }) => `${pad(x.d)}-${pad(x.m)}-${x.y}`;
