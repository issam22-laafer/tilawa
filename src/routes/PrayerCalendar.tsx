import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { useLocation } from "@/features/prayer/locationStore";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { LocationPrompt } from "@/features/home/PrayerRow";
import { dateInZone, hijriDate, SIX, useCalendar } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { APP_SLUG } from "@/config/app";
import { buildIcs, downloadFile as download } from "@/lib/prayer/ics";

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
              download(
                `${APP_SLUG}-${ym.y}-${String(ym.m).padStart(2, "0")}.ics`,
                buildIcs(
                  q.data!.map((d) => {
                    const [dd, mm, yy] = d.date.gregorian.date.split("-").map(Number);
                    return { date: { y: yy, m: mm, d: dd }, timings: d.timings };
                  }),
                  { tz: place.timezone, place: place.name, names },
                ),
                "text/calendar",
              )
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
              <tr className="border-b border-ink text-start text-[13px] text-muted [&>th]:sticky [&>th]:top-[var(--header-h,0px)] [&>th]:z-10 [&>th]:bg-surface">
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
                const [dd, mm, yy] = d.date.gregorian.date.split("-").map(Number);
                const friday = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay() === 5;
                return (
                  <tr
                    key={d.date.gregorian.date}
                    className={`border-b border-rule ${isToday ? "bg-accent-tint font-semibold text-ink shadow-[inset_3px_0_0_var(--accent)] rtl:shadow-[inset_-3px_0_0_var(--accent)]" : friday ? "bg-rule/50" : ""}`}
                    aria-current={isToday ? "date" : undefined}
                  >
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
