import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { useLocation } from "@/features/prayer/locationStore";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { LocationPrompt } from "@/features/home/PrayerRow";
import { dateInZone, hijriDate, SIX, useCalendar, type CalendarDay } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { APP_NAME, APP_SLUG } from "@/config/app";

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** iCalendar with IANA TZIDs (understood by Google, Apple and Outlook calendars). */
function toIcs(days: CalendarDay[], tz: string, place: string, names: Record<string, string>): string {
  const five = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${APP_NAME.latin}//Prayer times//AR`, "CALSCALE:GREGORIAN"];
  for (const d of days) {
    const [dd, mm, yyyy] = d.date.gregorian.date.split("-");
    for (const k of five) {
      const [h, m] = d.timings[k].split(":");
      const start = `${yyyy}${mm}${dd}T${h}${m}00`;
      const endMin = Number(h) * 60 + Number(m) + 15;
      const end = `${yyyy}${mm}${dd}T${String(Math.floor(endMin / 60) % 24).padStart(2, "0")}${String(endMin % 60).padStart(2, "0")}00`;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${yyyy}${mm}${dd}-${k}@${APP_SLUG}`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=${tz}:${start}`,
        `DTEND;TZID=${tz}:${end}`,
        `SUMMARY:${esc(names[k])}`,
        `LOCATION:${esc(place)}`,
        "END:VEVENT",
      );
    }
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export default function PrayerCalendar() {
  const { t } = useTranslation();
  const { n, digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const place = useLocation((s) => s.current);
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  const today = place ? dateInZone(place.timezone) : dateInZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [, tm, ty] = today.split("-").map(Number);
  const [ym, setYm] = useState({ y: ty, m: tm });
  const q = useCalendar(place, ym.y, ym.m);

  const monthLabel = new Intl.DateTimeFormat(lang === "ar" ? (place?.countryCode ? `ar-${place.countryCode}` : "ar") : lang, {
    month: "long",
    year: "numeric",
    numberingSystem: digits,
    timeZone: "UTC",
  }).format(Date.UTC(ym.y, ym.m - 1, 1));

  const shift = (d: number) =>
    setYm(({ y, m }) => {
      const nm = m + d;
      return nm < 1 ? { y: y - 1, m: 12 } : nm > 12 ? { y: y + 1, m: 1 } : { y, m: nm };
    });

  const names = Object.fromEntries(SIX.map((k) => [k, t(`prayer.${k.toLowerCase()}`)]));

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("prayer.monthly")} | ${t("site.name")}`}</title>
      <p className="text-[14px] print:hidden">
        <Link to="/prayer-times" className="link text-muted">
          {t("nav.prayer")}
        </Link>
      </p>
      <h1 className="mt-4 font-display text-[26px] font-bold">
        {t("prayer.monthly")} · {monthLabel}
      </h1>
      {place && <p className="mt-1 text-[14px] text-muted">{place.name}</p>}

      {!place && <LocationPrompt />}

      {place && (
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] print:hidden">
          <button type="button" className="link" onClick={() => shift(-1)}>
            {t("prayer.prevMonth")}
          </button>
          <button type="button" className="link" onClick={() => shift(1)}>
            {t("prayer.nextMonth")}
          </button>
          <span className="text-rule" aria-hidden="true">|</span>
          <button type="button" className="link" onClick={() => window.print()}>
            {t("prayer.print")}
          </button>
          <button
            type="button"
            className="link"
            disabled={!q.data}
            onClick={() =>
              download(`${APP_SLUG}-${ym.y}-${String(ym.m).padStart(2, "0")}.ics`, toIcs(q.data!, place.timezone, place.name, names), "text/calendar")
            }
          >
            {t("prayer.exportIcs")}
          </button>
          <button
            type="button"
            className="link"
            disabled={!q.data}
            onClick={() => {
              const head = ["date", ...SIX].join(",");
              const rows = q.data!.map((d) => [d.date.gregorian.date, ...SIX.map((k) => d.timings[k])].join(","));
              download(`${APP_SLUG}-${ym.y}-${String(ym.m).padStart(2, "0")}.csv`, [head, ...rows].join("\n"), "text/csv");
            }}
          >
            {t("prayer.exportCsv")}
          </button>
        </p>
      )}

      {place && q.isError && (
        <p className="mt-6 text-error">
          {t("prayer.error")}{" "}
          <button type="button" className="link" onClick={() => q.refetch()}>
            {t("common.retry")}
          </button>
        </p>
      )}

      {place && (
        <div className="mt-8">
          {/* Phones: Hijri date sits under the day so all six times fit without sideways scrolling. */}
          <table className="w-full table-fixed border-collapse text-[12.5px] tabular-nums sm:table-auto sm:text-[14px]">
            <thead>
              <tr className="border-b border-ink text-start text-[13px] text-muted">
                <th className="w-11 py-2 text-start font-normal sm:w-auto">{t("prayer.day")}</th>
                <th className="hidden py-2 text-start font-normal sm:table-cell">{t("prayer.hijri")}</th>
                {SIX.map((k) => (
                  <th key={k} className="px-0.5 py-2 text-start align-bottom text-[11px] font-normal leading-tight sm:px-0 sm:text-[13px]">
                    {names[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {q.isPending &&
                Array.from({ length: 10 }, (_, i) => (
                  <tr key={i} className="border-b border-rule">
                    <td colSpan={8} className="py-3">
                      <div className="skeleton h-4 w-full" />
                    </td>
                  </tr>
                ))}
              {q.data?.map((d) => {
                const isToday = d.date.gregorian.date === today;
                return (
                  <tr key={d.date.gregorian.date} className={`border-b border-rule ${isToday ? "text-accent" : ""}`} aria-current={isToday ? "date" : undefined}>
                    <td className="py-2.5 align-top">
                      {n(Number(d.date.gregorian.day))}
                      <span className={`block text-[10.5px] leading-tight sm:hidden ${isToday ? "" : "text-muted"}`}>
                        {hijriDate(d.date.gregorian.date, hijriOffset, lang, digits).split(" ").slice(0, 2).join(" ")}
                      </span>
                    </td>
                    <td className={`hidden py-2.5 sm:table-cell ${isToday ? "" : "text-muted"}`}>{hijriDate(d.date.gregorian.date, hijriOffset, lang, digits)}</td>
                    {SIX.map((k) => (
                      <td key={k} className="px-0.5 py-2.5 align-top sm:px-0">
                        {formatClock(d.timings[k], clock, digits, lang)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
