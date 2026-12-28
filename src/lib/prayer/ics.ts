import { BRAND } from "@/config/brand";
import type { TimingsMap } from "./calc";

const FIVE = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

export interface IcsDay {
  date: { y: number; m: number; d: number };
  timings: TimingsMap;
}

const pad = (n: number) => String(n).padStart(2, "0");
const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

/**
 * iCalendar for prayer times, using the place's IANA TZID (understood by Google, Apple, Outlook).
 * With `alarmMinutes` set, every prayer carries a VALARM so the phone's own calendar notifies —
 * the only reliable reminder a web app without a server can offer when it's closed.
 */
export function buildIcs(
  days: IcsDay[],
  opts: { tz: string; place: string; names: Record<string, string>; alarmMinutes?: number | null; refreshReminder?: { title: string; body: string } },
): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${BRAND.nameLatin}//Prayer Times//AR`, "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(`مواقيت الصلاة · ${BRAND.nameAr}`)}`];
  for (const day of days) {
    const ymd = `${day.date.y}${pad(day.date.m)}${pad(day.date.d)}`;
    for (const k of FIVE) {
      const [h, m] = day.timings[k].split(":").map(Number);
      // A Maghrib or Isha after midnight belongs to the next date.
      const start = h * 60 + m + ((k === "Maghrib" || k === "Isha") && h < 12 ? 1440 : 0);
      const at = (min: number) => {
        const u = new Date(Date.UTC(day.date.y, day.date.m - 1, day.date.d, 0, min));
        return `${u.getUTCFullYear()}${pad(u.getUTCMonth() + 1)}${pad(u.getUTCDate())}T${pad(u.getUTCHours())}${pad(u.getUTCMinutes())}00`;
      };
      lines.push(
        "BEGIN:VEVENT",
        `UID:${ymd}-${k}@${BRAND.domain}`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=${opts.tz}:${at(start)}`,
        `DTEND;TZID=${opts.tz}:${at(start + 15)}`,
        `SUMMARY:${esc(opts.names[k])}`,
        `LOCATION:${esc(opts.place)}`,
        "TRANSP:TRANSPARENT",
      );
      if (opts.alarmMinutes != null)
        lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(opts.names[k])}`, `TRIGGER:-PT${opts.alarmMinutes}M`, "END:VALARM");
      lines.push("END:VEVENT");
    }
  }
  if (opts.refreshReminder && days.length > 2) {
    // A nudge two days before the file runs out, at 09:00, to export the next month.
    const last = days[days.length - 3].date;
    const ymd = `${last.y}${pad(last.m)}${pad(last.d)}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ymd}-refresh@${BRAND.domain}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${opts.tz}:${ymd}T090000`,
      `DTEND;TZID=${opts.tz}:${ymd}T091500`,
      `SUMMARY:${esc(opts.refreshReminder.title)}`,
      `DESCRIPTION:${esc(opts.refreshReminder.body)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(opts.refreshReminder.title)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  // RFC 5545 asks for CRLF line endings.
  return lines.join("\r\n");
}

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
