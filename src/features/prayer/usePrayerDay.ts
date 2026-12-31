import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { dateInZone, hijriDate, minutesInZone, nextPrayer, useTimings } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";
import { useNow } from "@/lib/useDebounced";
import { useLocation } from "./locationStore";
import { usePrayerSettings } from "./prayerStore";

export function useRemaining() {
  const { t } = useTranslation();
  const { n } = useNumber();
  /** "in 1 h 20 min", or "35 minutes ago" for a time that is past. */
  return (mins: number) => {
    const whole = Math.floor(Math.abs(mins));
    const d = whole < 60 ? t("prayer.minutes", { count: whole, n: n(whole) }) : t("prayer.hoursMinutes", { h: n(Math.floor(whole / 60)), m: n(whole % 60) });
    return t(mins < 0 ? "prayer.ago" : "prayer.in", { d });
  };
}

/** Everything a "today" view needs for the saved place: timings, now, next prayer, both dates. */
export function usePrayerDay(tickMs = 20_000) {
  const { digits, lang } = useNumber();
  const place = useLocation((s) => s.current);
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  useNow(tickMs);
  // Recomputed on every render, so any re-render (worker tick, tab visible) sees the real time.
  const now = new Date();
  const date = place ? dateInZone(place.timezone, now) : null;
  const q = useTimings(place, date);
  const nowMin = place ? minutesInZone(place.timezone, now) : 0;
  const next = q.data ? nextPrayer(q.data.around, now.getTime()) : null;
  // The moment a prayer begins, not at the tick after it.
  const [, begun] = useState(0);
  const left = next ? next.at - now.getTime() : Infinity;
  useEffect(() => {
    if (left > tickMs) return;
    const id = setTimeout(() => begun((x) => x + 1), left + 30);
    return () => clearTimeout(id);
  });

  let dates: { greg: string; hijri: string } | null = null;
  if (date) {
    const [dd, mm, yyyy] = date.split("-").map(Number);
    const cc = place?.countryCode;
    const locale = lang === "ar" ? (cc ? `ar-${cc}` : "ar") : lang;
    let greg: string;
    try {
      greg = new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
        numberingSystem: digits,
        timeZone: "UTC",
      }).format(Date.UTC(yyyy, mm - 1, dd));
    } catch {
      greg = date;
    }
    dates = { greg, hijri: hijriDate(date, hijriOffset, lang, digits) };
  }

  return { place, q, nowMin, next, dates, date };
}

/** A DD-MM-YYYY day, some days later. By the calendar: a day on which the clocks change has 23 or 25 hours. */
export function shiftDate(date: string, by: number): string {
  const [d, m, y] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + by)).toISOString().slice(0, 10).split("-").reverse().join("-");
}

/** A DD-MM-YYYY day in words ("Today · Monday 21 December"), its Hijri date, and whether it is a Friday. */
export function useDayLabel(date: string | null, isToday: boolean, countryCode?: string) {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  if (!date) return { dayLabel: "", dayHijri: "", friday: false };
  const [d, m, y] = date.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d);
  let greg = date;
  try {
    // Month names follow the country, as in the monthly table (دجنبر in Morocco, ديسمبر in Egypt).
    greg = new Intl.DateTimeFormat(lang === "ar" && countryCode ? `ar-${countryCode}` : lang, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC", numberingSystem: digits }).format(utc);
  } catch {
    /* keep the raw date */
  }
  return { dayLabel: isToday ? `${t("prayer.today")} · ${greg}` : greg, dayHijri: hijriDate(date, hijriOffset, lang, digits), friday: new Date(utc).getUTCDay() === 5 };
}
