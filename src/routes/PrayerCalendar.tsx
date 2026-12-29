import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "@/features/prayer/locationStore";
import { LocationPrompt } from "@/features/home/PrayerRow";
import { MonthTable } from "@/features/prayer/MonthTable";
import { dateInZone, SIX, useCalcParams, useCalendar } from "@/lib/api/prayer";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { computeDay } from "@/lib/prayer/calc";
import { useNumber } from "@/lib/format";
import { APP_SLUG } from "@/config/app";
import { buildIcs, downloadFile as download } from "@/lib/prayer/ics";
import { BackLink, PageHeader } from "@/components/ui/Page";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { Button } from "@/components/ui/Button";
import { IconButton, ICON } from "@/components/ui/IconButton";
import * as Menu from "@/components/ui/dropdown";
import { MENU, MENU_ITEM } from "@/components/ui/menuStyle";
import { AppBarActions } from "@/components/mobile/AppBarActions";
import { useIsMobile } from "@/lib/useIsMobile";
import { CalendarPlus, ChevronLeft, ChevronRight, FileSpreadsheet, Printer, Share } from "lucide-react";

export default function PrayerCalendar() {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const place = useLocation((s) => s.current);
  const today = place ? dateInZone(place.timezone) : dateInZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [, tm, ty] = today.split("-").map(Number);
  const [ym, setYm] = useState({ y: ty, m: tm });
  const q = useCalendar(place, ym.y, ym.m);
  const calc = useCalcParams(place);
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  const mobile = useIsMobile();
  const thisMonth = ym.y === ty && ym.m === tm;
  // The month's name stays in sight above the table, whose own heading sticks right under it.
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = head.current;
    if (!el) return;
    const o = new ResizeObserver(() => el.parentElement?.style.setProperty("--month-h", `${el.offsetHeight}px`));
    o.observe(el);
    return () => o.disconnect();
  }, [place]);
  // Open on today's row.
  useEffect(() => {
    if (q.data && thisMonth) requestAnimationFrame(() => document.querySelector('tr[aria-current="date"]')?.scrollIntoView({ block: "center" }));
  }, [q.data, thisMonth]);
  // The Hijri months this Gregorian month spans ("Jumada II – Rajab 1448").
  const hijriSpan = (() => {
    try {
      const f = new Intl.DateTimeFormat(`${lang}-u-ca-islamic-umalqura`, { month: "long", year: "numeric", numberingSystem: digits, timeZone: "UTC" });
      const a = f.format(Date.UTC(ym.y, ym.m - 1, 1 + hijriOffset));
      const b = f.format(Date.UTC(ym.y, ym.m, hijriOffset));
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

  const fileName = `${APP_SLUG}-${ym.y}-${String(ym.m).padStart(2, "0")}`;
  // Print and the two exports: buttons beside the month on wide screens, one menu in the app bar on phones.
  const exports = [
    { label: t("prayer.print"), icon: Printer, disabled: false, run: () => window.print() },
    {
      label: t("prayer.exportIcs"),
      icon: CalendarPlus,
      disabled: !q.data,
      run: () =>
        download(
          `${fileName}.ics`,
          buildIcs(
            q.data!.map((d) => {
              const [dd, mm, yy] = d.date.gregorian.date.split("-").map(Number);
              const date = { y: yy, m: mm, d: dd };
              return { date, at: computeDay(place!.lat, place!.lng, place!.timezone, date, { ...calc, tune: calc.tuneMap }).at };
            }),
            { place: place!.name, names },
          ),
          "text/calendar",
        ),
    },
    {
      label: t("prayer.exportCsv"),
      icon: FileSpreadsheet,
      disabled: !q.data,
      run: () => {
        const head = ["date", ...SIX].join(",");
        const rows = q.data!.map((d) => [d.date.gregorian.date, ...SIX.map((k) => d.timings[k])].join(","));
        download(`${fileName}.csv`, [head, ...rows].join("\n"), "text/csv");
      },
    },
  ];

  return (
    <section className="page mx-auto max-w-[var(--w-list)]">
      <title>{`${t("prayer.monthly")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("prayer.monthlyMetaDescription")} />
      <BackLink to="/prayer-times" label={t("nav.prayer")} />
      <PageHeader title={t("prayer.monthly")} subtitle={place?.name} />

      {place && (
        <AppBarActions>
          <Menu.Root>
            <Menu.Trigger asChild>
              <IconButton label={t("prayer.exportMenu")}>
                <Share {...ICON} />
              </IconButton>
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content align="end" sideOffset={4} collisionPadding={12} className={MENU}>
                {exports.map((x) => (
                  <Menu.Item key={x.label} className={MENU_ITEM} disabled={x.disabled} onSelect={x.run}>
                    <x.icon size={20} strokeWidth={1.5} aria-hidden="true" />
                    {x.label}
                  </Menu.Item>
                ))}
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </AppBarActions>
      )}

      {!place && <LocationPrompt />}

      {/* The month, always visible (the title moves into the app bar on phones), with previous / next. */}
      {place && (
        <div ref={head} className="sticky top-[var(--header-h,0px)] z-20 -mx-1 mt-1 flex flex-wrap items-center justify-between gap-3 bg-bg px-1 py-1 md:mt-3 print:static">
          <div className="flex items-center gap-1 max-md:w-full max-md:justify-between">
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
          {!mobile && (
            <div className="flex flex-wrap items-center gap-1 print:hidden">
              {exports.map((x) => (
                <Button key={x.label} size="sm" variant="ghost" icon={<x.icon size={16} strokeWidth={1.6} />} disabled={x.disabled} onClick={x.run}>
                  {x.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {place && q.isError && (
        <LoadErrorOrOffline onRetry={() => q.refetch()} message={t("prayer.error")} />
      )}

      {place && (
        <MonthTable days={q.data} rows={new Date(ym.y, ym.m, 0).getDate()} today={today} />
      )}
    </section>
  );
}
