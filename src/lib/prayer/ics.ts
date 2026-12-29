import { BRAND } from "@/config/brand";
import type { DayKey } from "./calc";

const FIVE = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

export interface IcsDay {
  date: { y: number; m: number; d: number };
  /** The instants (epoch ms), from computeDay. */
  at: Record<DayKey, number>;
}

const pad = (n: number) => String(n).padStart(2, "0");
const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");
const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

/**
 * iCalendar for prayer times, in UTC: right in every calendar, whatever it knows of the place's time zone.
 * With `alarmMinutes` set, every prayer carries a VALARM so the phone's own calendar notifies —
 * the only reliable reminder a web app without a server can offer when it's closed.
 */
export function buildIcs(
  days: IcsDay[],
  opts: { place: string; names: Record<string, string>; alarmMinutes?: number | null; refreshReminder?: { title: string; body: string } },
): string {
  const stamp = utc(Date.now());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${BRAND.nameLatin}//Prayer Times//AR`, "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(`مواقيت الصلاة · ${BRAND.nameAr}`)}`];
  for (const day of days) {
    const ymd = `${day.date.y}${pad(day.date.m)}${pad(day.date.d)}`;
    for (const k of FIVE) {
      lines.push(
        "BEGIN:VEVENT",
        `UID:${ymd}-${k}@${BRAND.domain}`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${utc(day.at[k])}`,
        `DTEND:${utc(day.at[k] + 15 * 60_000)}`,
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
    // A nudge two days before the file runs out, in the morning, to export the next month.
    const { date: last, at } = days[days.length - 3];
    const morning = at.Dhuhr - 3 * 3_600_000;
    const ymd = `${last.y}${pad(last.m)}${pad(last.d)}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ymd}-refresh@${BRAND.domain}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${utc(morning)}`,
      `DTEND:${utc(morning + 15 * 60_000)}`,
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
