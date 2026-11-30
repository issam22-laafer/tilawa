import { useTranslation } from "react-i18next";
import { dateInZone, hijriDate, minutesInZone, nextPrayer, useTimings } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";
import { useNow } from "@/lib/useDebounced";
import { useLocation } from "./locationStore";
import { usePrayerSettings } from "./prayerStore";

export function useRemaining() {
  const { t } = useTranslation();
  const { n } = useNumber();
  return (mins: number) => {
    const whole = Math.floor(mins);
    if (whole < 60) return t("prayer.in", { d: t("prayer.minutes", { count: whole, n: n(whole) }) });
    return t("prayer.in", { d: t("prayer.hoursMinutes", { h: n(Math.floor(whole / 60)), m: n(whole % 60) }) });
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
  const next = q.data ? nextPrayer(q.data.timings, nowMin) : null;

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
