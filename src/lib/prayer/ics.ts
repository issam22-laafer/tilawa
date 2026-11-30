import { APP_NAME, APP_SLUG } from "@/config/app";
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
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${APP_NAME.latin}//Prayer times//AR`, "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(`${APP_NAME.ar} · ${opts.place}`)}`];
  for (const day of days) {
    const ymd = `${day.date.y}${pad(day.date.m)}${pad(day.date.d)}`;
    for (const k of FIVE) {
      const [h, m] = day.timings[k].split(":").map(Number);
      const end = h * 60 + m + 15;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${ymd}-${k}@${APP_SLUG}`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=${opts.tz}:${ymd}T${pad(h)}${pad(m)}00`,
        `DTEND;TZID=${opts.tz}:${ymd}T${pad(Math.floor(end / 60) % 24)}${pad(end % 60)}00`,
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
      `UID:${ymd}-refresh@${APP_SLUG}`,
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
