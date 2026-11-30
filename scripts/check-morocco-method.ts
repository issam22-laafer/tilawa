#!/usr/bin/env -S node --experimental-strip-types
/**
 * Dev-only check: on-device Morocco times (adhan-js, method 21 params in src/lib/prayer/calc.ts)
 * must match Aladhan method 21 within ±1 minute for 30 days in five Moroccan cities.
 *
 *   node --experimental-strip-types scripts/check-morocco-method.ts [year] [month]
 */
import { computeTimings } from "../src/lib/prayer/calc.ts";

const CITIES = [
  { name: "Casablanca", lat: 33.5731, lng: -7.5898 },
  { name: "Rabat", lat: 34.0209, lng: -6.8416 },
  { name: "Fes", lat: 34.0331, lng: -5.0003 },
  { name: "Agadir", lat: 30.4278, lng: -9.5981 },
  { name: "Tangier", lat: 35.7595, lng: -5.834 },
];
const TZ = "Africa/Casablanca";
const PRAYERS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

const now = new Date();
const year = Number(process.argv[2] ?? now.getFullYear());
const month = Number(process.argv[3] ?? now.getMonth() + 1);
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

let worst = 0;
let failures = 0;
const drift: Record<string, number[]> = Object.fromEntries(PRAYERS.map((p) => [p, []]));
for (const city of CITIES) {
  const url = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${city.lat}&longitude=${city.lng}&method=21&timezonestring=${TZ}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const days = ((await res.json()) as { data: { timings: Record<string, string>; date: { gregorian: { day: string } } }[] }).data.slice(0, 30);
  for (const day of days) {
    const d = Number(day.date.gregorian.day);
    const ours = computeTimings(city.lat, city.lng, TZ, { y: year, m: month, d }, { method: 21, school: 0, latitudeRule: null, tune: {} });
    for (const p of PRAYERS) {
      const diff = toMin(ours[p]) - toMin(day.timings[p].slice(0, 5));
      drift[p].push(diff);
      worst = Math.max(worst, Math.abs(diff));
      if (Math.abs(diff) > 1) {
        failures++;
        if (failures <= 15) console.log(`✗ ${city.name} ${year}-${month}-${d} ${p}: ours ${ours[p]} vs Aladhan ${day.timings[p].slice(0, 5)} (${diff > 0 ? "+" : ""}${diff})`);
      }
    }
  }
}
for (const p of PRAYERS) {
  const xs = drift[p];
  console.log(`${p.padEnd(8)} mean ${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2)} min, range ${Math.min(...xs)}..${Math.max(...xs)}`);
}
if (failures) {
  console.error(`\n✗ ${failures} values differ by more than 1 minute (worst ${worst}).`);
  process.exit(1);
}
console.log(`\n✓ ${CITIES.length} cities × 30 days × 6 prayers within ±1 min of Aladhan method 21 (worst ${worst} min).`);
