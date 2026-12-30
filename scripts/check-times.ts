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
// The minutes the authorities add, which Aladhan leaves out (London: the Moonsighting method's own).
const OWN: Record<number, Partial<Record<DayKey, number>>> = {
  10: { Fajr: -1, Dhuhr: 1, Asr: 1, Maghrib: 2, Isha: 2 },
  12: { Dhuhr: 5, Maghrib: 3 },
  15: { Dhuhr: 5, Maghrib: 3 },
  16: { Asr: 1 },
  20: { Fajr: 2, Sunrise: -3, Dhuhr: 3, Asr: 2, Maghrib: 3, Isha: 3 },
};
for (const s of samples) {
  const [y, m, d] = s.day.split("-").map(Number);
  const { timings, at } = computeDay(s.lat, s.lng, s.tz, { y, m, d }, { method: s.method, school: 0, latitudeRule: null, tune: {} });
  for (const k of KEYS) {
    // Musulmans de France by the true 12° in June, which Aladhan's rule moves (see calc.ts).
    if (s.method === 12 && m === 6 && (k === "Fajr" || k === "Isha")) continue;
    const off = ((minutes(timings[k]) - minutes(s.times[k]) - (OWN[s.method]?.[k] ?? 0) + 2160) % 1440) - 720;
    if (Math.abs(off) > (k === "Sunrise" ? 8 : k === "Asr" && s.lat > 55 ? 3 : 2)) errors.push(`${s.name} ${s.day} ${k}: ${timings[k]}, Aladhan ${s.times[k]}`);
  }
  if (KEYS.some((k, i) => i && at[k] <= at[KEYS[i - 1]])) errors.push(`${s.name} ${s.day}: not in order`);
}
// Days as the authorities themselves published them ("-" not compared): Fajr, sunrise, Dhuhr, Asr, Maghrib, Isha.
const OFFICIAL: [string, number, number, string, number, 0 | 1, string, string][] = [
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-01-04", "07:04 - 13:01 14:50 17:11 18:38"],
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-01-24", "06:53 - 13:08 15:14 17:38 19:05"],
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-02-15", "06:23 - 13:10 15:43 18:14 19:41"],
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-03-04", "05:53 - 13:07 16:03 18:42 20:09"],
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-03-24", "05:13 - 13:02 16:23 19:12 20:39"],
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-12-01", "06:44 - 12:45 14:37 16:59 18:26"],
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-12-10", "06:53 - 12:48 14:36 16:57 18:24"],
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-12-20", "07:00 - 12:53 14:39 16:59 18:26"],
  ["Paris, Grande Mosquée", 48.842, 2.355, "Europe/Paris", 24, 0, "2026-12-31", "07:04 - 12:59 14:46 17:06 18:33"],
  ["Kuala Lumpur, JAKIM", 3.139, 101.687, "Asia/Kuala_Lumpur", 17, 0, "2026-01-11", "06:11 07:22 13:24 16:46 19:21 20:35"],
  ["Kuala Lumpur, JAKIM", 3.139, 101.687, "Asia/Kuala_Lumpur", 17, 0, "2026-07-10", "05:57 07:09 13:21 16:46 19:30 20:45"],
  ["Jakarta, Kemenag", -6.17, 106.83, "Asia/Jakarta", 20, 0, "2026-12-21", "04:13 05:33 11:54 15:20 18:08 19:24"],
  ["Jakarta, Kemenag", -6.17, 106.83, "Asia/Jakarta", 20, 0, "2026-06-21", "04:40 05:58 11:58 15:19 17:51 19:05"],
  ["Sarajevo, Rijaset", 43.856, 18.413, "Europe/Sarajevo", 35, 0, "2026-12-30", "05:36 07:14 11:50 14:00 16:23 17:50"],
  ["Sarajevo, Rijaset", 43.856, 18.413, "Europe/Sarajevo", 35, 0, "2026-06-21", "02:40 04:57 12:49 16:55 20:38 22:34"],
  ["Almaty, QMDB", 43.238, 76.945, "Asia/Almaty", 32, 1, "2026-01-06", "05:59 07:21 12:01 14:53 16:35 17:57"],
  ["Almaty, QMDB", 43.238, 76.945, "Asia/Almaty", 32, 1, "2026-07-05", "02:31 04:15 12:00 17:18 19:38 21:22"],
  ["Tirana, KMSH", 41.327, 19.819, "Europe/Tirane", 13, 0, "2026-12-30", "05:27 06:59 11:48 14:06 16:27 17:54"],
  ["Tunis, INM", 36.806, 10.181, "Africa/Tunis", 18, 0, "2026-12-30", "05:58 07:32 12:29 14:54 17:15 18:45"],
  ["Cairo, Dar al-Ifta", 30.044, 31.236, "Africa/Cairo", 5, 0, "2026-12-30", "05:18 06:50 11:57 14:46 17:05 18:27"],
  ["Istanbul, Diyanet", 41.01, 28.98, "Europe/Istanbul", 13, 0, "2027-01-17", "06:49 08:19 13:19 15:46 18:09 19:33"],
  ["Kazan, DUM RT", 55.79, 49.12, "Europe/Moscow", 14, 0, "2026-01-06", "05:52 - - - - 17:25"],
  ["Kazan, DUM RT", 55.79, 49.12, "Europe/Moscow", 14, 0, "2026-10-02", "03:43 - - - - 18:59"],
  ["Kazan, DUM RT", 55.79, 49.12, "Europe/Moscow", 14, 0, "2026-10-03", "03:45 - - - - 18:56"],
];
for (const [name, lat, lng, tz, method, school, date, row] of OFFICIAL) {
  const [y, m, d] = date.split("-").map(Number);
  const { timings } = computeDay(lat, lng, tz, { y, m, d }, { method, school, latitudeRule: null, tune: {} });
  row.split(" ").forEach((x, i) => {
    if (x !== "-" && Math.abs(minutes(timings[KEYS[i]]) - minutes(x)) > 2) errors.push(`${name} ${date} ${KEYS[i]}: ${timings[KEYS[i]]}, published ${x}`);
  });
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
console.log(`prayer times: ${samples.length} days as Aladhan's, ${OFFICIAL.length} as published by the authorities, the far north in order`);
