import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { useLocation } from "@/features/prayer/locationStore";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { LocationPrompt } from "@/features/home/PrayerRow";
import { dateInZone, hijriDate, SIX, useCalendar } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { APP_SLUG } from "@/config/app";
import { buildIcs, downloadFile as download } from "@/lib/prayer/ics";
import { BackLink, PageHeader } from "@/components/ui/Page";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { CalendarPlus, ChevronLeft, ChevronRight, FileSpreadsheet, Printer } from "lucide-react";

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

  // Previous points to the start of the reading direction (→ in RTL), next to the end.
  const rtl = lang === "ar";
  const PrevIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;
  const shift = (d: number) =>
    setYm(({ y, m }) => {
      const nm = m + d;
      return nm < 1 ? { y: y - 1, m: 12 } : nm > 12 ? { y: y + 1, m: 1 } : { y, m: nm };
    });

  const names = Object.fromEntries(SIX.map((k) => [k, t(`prayer.${k.toLowerCase()}`)]));

  return (
    <section className="page">
      <title>{`${t("prayer.monthly")} | ${t("site.name")}`}</title>
      <BackLink to="/prayer-times" label={t("nav.prayer")} />
      <PageHeader title={t("prayer.monthly")} subtitle={place?.name} />

      {!place && <LocationPrompt />}

      {place && (
        <>
        {/* The month, always visible (the title moves into the app bar on phones), with previous / next. */}
        <div className="card mt-4 flex max-w-[480px] items-center justify-between px-1 py-1 print:hidden">
          <IconButton label={t("prayer.prevMonth")} onClick={() => shift(-1)}>
            <PrevIcon size={20} strokeWidth={1.75} />
          </IconButton>
          <p className="font-display text-[19px] font-bold" aria-live="polite">
            {monthLabel}
          </p>
          <IconButton label={t("prayer.nextMonth")} onClick={() => shift(1)}>
            <NextIcon size={20} strokeWidth={1.75} />
          </IconButton>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1 print:hidden">
          <Button size="sm" variant="ghost" icon={<Printer size={16} strokeWidth={1.6} />} onClick={() => window.print()}>
            {t("prayer.print")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<CalendarPlus size={16} strokeWidth={1.6} />}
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
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<FileSpreadsheet size={16} strokeWidth={1.6} />}
            disabled={!q.data}
            onClick={() => {
              const head = ["date", ...SIX].join(",");
              const rows = q.data!.map((d) => [d.date.gregorian.date, ...SIX.map((k) => d.timings[k])].join(","));
              download(`${APP_SLUG}-${ym.y}-${String(ym.m).padStart(2, "0")}.csv`, [head, ...rows].join("\n"), "text/csv");
            }}
          >
            {t("prayer.exportCsv")}
          </Button>
        </div>
        </>
      )}

      {place && q.isError && (
        <LoadErrorOrOffline onRetry={() => q.refetch()} message={t("prayer.error")} />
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
                    className={`border-b border-rule ${isToday ? "tint font-semibold shadow-[inset_3px_0_0_var(--accent)] rtl:shadow-[inset_-3px_0_0_var(--accent)]" : friday ? "bg-rule/50" : ""}`}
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
