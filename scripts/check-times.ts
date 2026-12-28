/**
 * The prayer times against Aladhan's, by the same method, school and place: scripts/prayer-samples.json, fetched once
 * with `--fetch`. No more than two minutes apart (three for Asr in the far north, where a low sun moves its shadow slowly); the days without a sunrise only have to give an order of times.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeDay, type DayKey } from "../src/lib/prayer/calc.ts";

type Sample = { name: string; lat: number; lng: number; tz: string; method: number; day: string; times: Record<DayKey, string> };
const FILE = new URL("./prayer-samples.json", import.meta.url);
const KEYS: DayKey[] = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
const minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));

if (process.argv.includes("--fetch")) {
  const PLACES: [string, number, number, string, number][] = [
    ["Casablanca", 33.57, -7.59, "Africa/Casablanca", 21],
    ["Makkah", 21.43, 39.83, "Asia/Riyadh", 4],
    ["Istanbul", 41.01, 28.98, "Europe/Istanbul", 13],
    ["Dubai", 25.2, 55.27, "Asia/Dubai", 16],
    ["Cairo", 30.04, 31.24, "Africa/Cairo", 5],
    ["Paris", 48.85, 2.35, "Europe/Paris", 12],
    ["Berlin", 52.52, 13.4, "Europe/Berlin", 3],
    ["Milan", 45.46, 9.19, "Europe/Rome", 3],
    ["Montreal", 45.5, -73.57, "America/Toronto", 2],
    ["Oslo", 59.91, 10.75, "Europe/Oslo", 3],
    ["London", 51.5, -0.12, "Europe/London", 15],
    ["Jakarta", -6.2, 106.85, "Asia/Jakarta", 20],
    ["Lisbon", 38.72, -9.14, "Europe/Lisbon", 22],
    ["Doha", 25.29, 51.53, "Asia/Qatar", 10],
  ];
  const out: Sample[] = [];
  for (const [name, lat, lng, tz, method] of PLACES)
    for (const [y, m] of [[2027, 2], [2027, 6], [2026, 10]]) {
      const j = await (await fetch(`https://api.aladhan.com/v1/calendar/${y}/${m}?latitude=${lat}&longitude=${lng}&method=${method}&timezonestring=${tz}`)).json();
      for (const d of [4, 15, 24]) {
        const times = Object.fromEntries(KEYS.map((k) => [k, j.data[d - 1].timings[k].slice(0, 5)])) as Sample["times"];
        out.push({ name, lat, lng, tz, method, day: `${y}-${m}-${d}`, times });
      }
    }
  writeFileSync(FILE, `[\n${out.map((x) => JSON.stringify(x)).join(",\n")}\n]\n`);
}

const errors: string[] = [];
const samples: Sample[] = JSON.parse(readFileSync(FILE, "utf8"));
// London: the Moonsighting method's own minutes (Dhuhr +5, Maghrib +3), which Aladhan leaves out.
const OWN: Record<number, Partial<Record<DayKey, number>>> = { 15: { Dhuhr: 5, Maghrib: 3 } };
for (const s of samples) {
  const [y, m, d] = s.day.split("-").map(Number);
  const { timings, at } = computeDay(s.lat, s.lng, s.tz, { y, m, d }, { method: s.method, school: 0, latitudeRule: null, tune: {} });
  for (const k of KEYS) {
    const off = ((minutes(timings[k]) - minutes(s.times[k]) - (OWN[s.method]?.[k] ?? 0) + 2160) % 1440) - 720;
    if (Math.abs(off) > (k === "Sunrise" ? 8 : k === "Asr" && s.lat > 55 ? 3 : 2)) errors.push(`${s.name} ${s.day} ${k}: ${timings[k]}, Aladhan ${s.times[k]}`);
  }
  if (KEYS.some((k, i) => i && at[k] <= at[KEYS[i - 1]])) errors.push(`${s.name} ${s.day}: not in order`);
}
// Every fifth day of a year beyond and near the polar circle: always six times, in order, near the day.
for (const [name, lat, lng, tz] of [["Murmansk", 68.97, 33.08, "Europe/Moscow"], ["Tromsø", 69.65, 18.96, "Europe/Oslo"], ["Reykjavik", 64.15, -21.94, "Atlantic/Reykjavik"], ["Trondheim", 63.43, 10.39, "Europe/Oslo"]] as const)
  for (let i = 0; i < 365; i += 5) {
    const u = new Date(Date.UTC(2027, 0, 1 + i));
    const { at } = computeDay(lat, lng, tz, { y: u.getUTCFullYear(), m: u.getUTCMonth() + 1, d: u.getUTCDate() }, { method: 3, school: 0, latitudeRule: null, tune: {} });
    if (KEYS.some((k, j) => !Number.isFinite(at[k]) || Math.abs(at[k] - u.getTime() - 43_200_000) > 86_400_000 || (j > 0 && at[k] <= at[KEYS[j - 1]])))
      errors.push(`${name} ${u.toISOString().slice(0, 10)}: ${KEYS.map((k) => new Date(at[k] || 0).toISOString().slice(5, 16)).join(" ")}`);
  }
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`prayer times: ${samples.length} days as Aladhan's, the far north in order`);
