import { useEffect, useState } from "react";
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
  const thisMonth = ym.y === ty && ym.m === tm;
  // Open on today's row.
  useEffect(() => {
    if (q.data && thisMonth) requestAnimationFrame(() => document.querySelector('tr[aria-current="date"]')?.scrollIntoView({ block: "center" }));
  }, [q.data, thisMonth]);
  // The Hijri months this Gregorian month spans ("Jumada II – Rajab 1448").
  const hijriSpan = (() => {
    try {
      const f = new Intl.DateTimeFormat(`${lang}-u-ca-islamic-umalqura`, { month: "long", year: "numeric", numberingSystem: digits });
      const a = f.format(new Date(ym.y, ym.m - 1, 1));
      const b = f.format(new Date(ym.y, ym.m, 0));
      return a === b ? a : `${a} – ${b}`;
    } catch {
      return "";
    }
  })();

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
    <section className="page mx-auto max-w-[var(--w-list)]">
      <title>{`${t("prayer.monthly")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("prayer.monthlyMetaDescription")} />
      <BackLink to="/prayer-times" label={t("nav.prayer")} />
      <PageHeader title={t("prayer.monthly")} subtitle={place?.name} />

      {!place && <LocationPrompt />}

      {place && (
        <>
        {/* The month, always visible (the title moves into the app bar on phones), with previous / next. */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <IconButton label={t("prayer.prevMonth")} onClick={() => shift(-1)} className="print:hidden">
              <PrevIcon size={20} strokeWidth={1.5} />
            </IconButton>
            <div className="min-w-[10rem] text-center" aria-live="polite">
              <p className="text-[18px] font-semibold text-text">{monthLabel}</p>
              {hijriSpan && <p className="text-[13px] text-text-2">{hijriSpan}</p>}
            </div>
            <IconButton label={t("prayer.nextMonth")} onClick={() => shift(1)} className="print:hidden">
              <NextIcon size={20} strokeWidth={1.5} />
            </IconButton>
            {!thisMonth && (
              <Button size="sm" variant="ghost" className="print:hidden" onClick={() => setYm({ y: ty, m: tm })}>
                {t("prayer.thisMonth")}
              </Button>
            )}
          </div>
        <div className="flex flex-wrap items-center gap-1 print:hidden">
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
        </div>
        </>
      )}

      {place && q.isError && (
        <LoadErrorOrOffline onRetry={() => q.refetch()} message={t("prayer.error")} />
      )}

      {place && (
        <div className="mt-6 overflow-clip border-b border-border print:border-0">
          {/* Phones: Hijri date sits under the day so all six times fit without sideways scrolling. */}
          <table className="w-full table-fixed border-collapse text-[13px] tabular-nums sm:table-auto sm:text-[14px]">
            <thead>
              <tr className="border-b border-border-strong text-start text-[13px] text-text-2 sm:text-[13px] [&>th]:sticky [&>th]:top-[var(--header-h,0px)] [&>th]:z-10 [&>th]:bg-surface">
                <th className="w-12 py-2.5 ps-3 text-start font-medium sm:w-auto sm:ps-4">{t("prayer.day")}</th>
                <th className="hidden py-2.5 text-start font-medium sm:table-cell">{t("prayer.hijri")}</th>
                {SIX.map((k) => (
                  <th key={k} className="px-0.5 py-2.5 text-start align-bottom font-medium leading-tight sm:px-0">
                    <span className="sm:hidden">{t(`prayer.short_${k.toLowerCase()}`)}</span>
                    <span className="max-sm:hidden">{names[k]}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* One placeholder row per day of the month: 10 rows grew to 31 when the data came (layout shift). */}
              {q.isPending &&
                Array.from({ length: new Date(ym.y, ym.m, 0).getDate() }, (_, i) => (
                  <tr key={i} className="border-b border-border">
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
                    className={`border-b border-border last:border-b-0 ${isToday ? "bg-accent-tint font-semibold" : friday ? "bg-surface-2" : ""}`}
                    aria-current={isToday ? "date" : undefined}
                  >
                    <td className="py-2.5 ps-3 align-top sm:ps-4">
                      {n(Number(d.date.gregorian.day))}
                      <span className={`block text-[13px] leading-tight sm:hidden ${isToday ? "" : "text-text-2"}`}>
                        {hijriDate(d.date.gregorian.date, hijriOffset, lang, digits).split(" ").slice(0, 2).join(" ")}
                      </span>
                    </td>
                    <td className={`hidden py-2.5 sm:table-cell ${isToday ? "" : "text-text-2"}`}>{hijriDate(d.date.gregorian.date, hijriOffset, lang, digits)}</td>
                    {SIX.map((k) => (
                      <td key={k} className="px-0.5 py-2.5 align-top sm:px-0">
                        <bdi>{formatClock(d.timings[k], clock, digits, lang)}</bdi>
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
