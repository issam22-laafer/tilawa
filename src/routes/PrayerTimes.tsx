import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, ListChecks, ChevronDown, ChevronLeft, ChevronRight, Compass, LocateFixed, MapPin } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { Button } from "@/components/ui/Button";
import { PageHeader, SectionHeader } from "@/components/ui/Page";
import { useUi } from "@/components/ui/uiStore";
import { useSettings } from "@/features/settings/store";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { CalcSettings } from "@/features/prayer/CalcSettings";
import { AdhanSettings } from "@/features/prayer/AdhanSettings";
import { RamadanCard } from "@/features/ramadan/RamadanCard";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { NextPrayerCard, PrayerDayList } from "@/features/prayer/PrayerDay";
import { isRamadan } from "@/features/home/Today";
import { dateInZone, hijriDate, toMinutes, useCalcParams, useTimings } from "@/lib/api/prayer";
import { methodName } from "@/lib/prayer/methods";
import { formatClock, useNumber } from "@/lib/format";


/** No saved place: the only thing to do is set one. */
function EmptyLocation() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  return (
    <div className="card mt-6 max-w-[560px] p-4 md:p-5">
      <IconBadge icon={MapPin} size="lg" />
      <p className="mt-4 text-[18px] font-semibold">{t("home.setCityPrompt")}</p>
      <p className="mt-1 text-[14px] text-text-3">{t("prayer.locationWhy")}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="primary" icon={<LocateFixed size={18} strokeWidth={1.5} />} loading={geo.status === "locating"} onClick={geo.locate}>
          {t("prayer.useMyLocation")}
        </Button>
        <Button variant="ghost" onClick={() => setCityOpen(true)}>
          {t("prayer.searchCity")}
        </Button>
      </div>
      {geo.status === "denied" && <p className="mt-3 text-[14px] text-text-2">{t("prayer.geoBlocked")}</p>}
    </div>
  );
}

/** A large tappable tile for a prayer tool (monthly table, qibla): icon, title, one line under it. */
function ToolTile({ to, icon, title, sub, section }: { to: string; icon: typeof Compass; title: string; sub: string; section: string }) {
  const Chevron = document.documentElement.dir === "rtl" ? ChevronLeft : ChevronRight;
  return (
    <Link to={to} data-section={section} className="clickable group flex min-h-[72px] items-center gap-3 rounded-[var(--r-lg)] border border-border bg-surface p-4">
      <IconBadge icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text">{title}</span>
        <span className="block truncate text-[13px] text-text-2">{sub}</span>
      </span>
      <Chevron size={18} strokeWidth={1.5} className="shrink-0 text-text-3 transition-transform group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

/** A titled block of the page's lower half: heading, a one-line explanation, then its content. */
function Part({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mt-12 scroll-mt-24 md:mt-16">
      <SectionHeader id={`${id}-h`} title={title} />
      {intro && <p className="-mt-1 mb-4 max-w-[680px] text-[14px] leading-[1.7] text-text-2">{intro}</p>}
      {children}
    </section>
  );
}

export default function PrayerTimes() {
  const { t } = useTranslation();
  const { digits, lang, n } = useNumber();
  const clock = useSettings((s) => s.clock);
  const setCityOpen = useUi((s) => s.setCityOpen);
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  const { place, q: todayQ, nowMin, next } = usePrayerDay(15_000);
  const calc = useCalcParams(place);
  const geo = useGeoLocate(lang);
  const { hash } = useRouterLocation();
  const [calcOpen, setCalcOpen] = useState(hash === "#calc");
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (hash === "#calc") setCalcOpen(true);
    if (hash) requestAnimationFrame(() => document.querySelector(hash)?.scrollIntoView());
  }, [hash]);

  // The day shown in the list (today by default; arrows move a day at a time).
  const dayDate = place ? dateInZone(place.timezone, new Date(Date.now() + offset * 86_400_000)) : null;
  const dayQ = useTimings(place, offset === 0 ? null : dayDate);
  const q = offset === 0 ? todayQ : dayQ;
  const timings = q.data?.timings;
  const today = todayQ.data?.timings;

  const fmt = (v?: string) => (v ? formatClock(v, clock, digits, lang) : "—");
  const [dayLabel, dayHijri] = (() => {
    if (!dayDate) return ["", ""];
    const [dd, mm, yyyy] = dayDate.split("-").map(Number);
    let greg = dayDate;
    try {
      greg = new Intl.DateTimeFormat(lang, {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "UTC",
        numberingSystem: digits,
      }).format(Date.UTC(yyyy, mm - 1, dd));
    } catch {
      /* keep the raw date */
    }
    return [offset === 0 ? `${t("prayer.today")} · ${greg}` : greg, hijriDate(dayDate, hijriOffset, lang, digits)];
  })();
  const friday = dayDate ? new Date(Date.UTC(+dayDate.slice(6), +dayDate.slice(3, 5) - 1, +dayDate.slice(0, 2))).getUTCDay() === 5 : false;
  const ramadan = isRamadan();

  return (
    <section className="page mx-auto max-w-[var(--w-list)]">
      <title>{`${t("nav.prayer")}${place ? ` · ${place.name}` : ""} · ${t("site.name")}`}</title>
      <meta name="description" content={t("prayer.metaDescription")} />
      <PageHeader title={t("nav.prayer")} />

      {!place && <EmptyLocation />}

      {place && (
        <>
          {/* Where and how: the city (tap to change), locate me, and the method, which jumps to its settings. */}
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <button
              type="button"
              onClick={() => setCityOpen(true)}
              aria-label={`${t("prayer.changeCity")}: ${place.name}`}
              className="clickable inline-flex h-10 min-w-0 max-w-full items-center gap-2 rounded-full border border-border bg-surface ps-3 pe-4 text-[15px]"
            >
              <MapPin size={18} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
              <span className="truncate font-medium text-text">{place.name}</span>
              {place.country && <span className="hidden truncate text-text-2 sm:inline">· {place.country}</span>}
              <ChevronDown size={16} strokeWidth={1.75} className="shrink-0 text-text-2" aria-hidden="true" />
            </button>
            <Button variant="ghost" size="sm" icon={<LocateFixed />} loading={geo.status === "locating"} onClick={geo.locate}>
              {t("prayer.useMyLocation")}
            </Button>
            <a href="#calc" onClick={() => setCalcOpen(true)} className="link basis-full text-[13px] sm:ms-auto sm:basis-auto">
              {t("prayer.methodLine", { name: methodName(calc.method, lang) })}
            </a>
          </div>
          {geo.status === "denied" && <p className="mt-2 text-[14px] text-text-2">{t("prayer.geoBlocked")}</p>}

          {todayQ.isError && !todayQ.data && (
            <div className="mt-6 flex flex-wrap items-center gap-3" role="alert">
              <p className="text-danger">{t("prayer.error")}</p>
              <Button variant="secondary" size="sm" onClick={() => todayQ.refetch()}>
                {t("common.retry")}
              </Button>
            </div>
          )}

          {/* Today at a glance. Phones: hero, the day, tools. Desktop: hero over tools on one side, the day on the other. */}
          <div className="mt-6 grid gap-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-6">
            <NextPrayerCard
              timings={today}
              tz={place.timezone}
              nowMin={nowMin}
              next={next}
              extra={
                ramadan && today ? (
                  <p className="mt-4 border-t border-[color-mix(in_oklab,var(--accent)_20%,transparent)] pt-3 text-[15px] font-medium text-accent">
                    <bdi>
                      {toMinutes(today.Fajr) <= nowMin && nowMin < toMinutes(today.Maghrib) ? t("prayer.iftarAt", { time: fmt(today.Maghrib) }) : t("prayer.suhoorAt", { time: fmt(today.Fajr) })}
                    </bdi>
                  </p>
                ) : undefined
              }
            />
            <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <PrayerDayList
                timings={timings}
                nowMin={nowMin}
                next={next}
                live={offset === 0}
                friday={friday}
                dayLabel={dayLabel}
                hijri={dayHijri}
                onPrev={() => setOffset((o) => o - 1)}
                onNext={() => setOffset((o) => o + 1)}
                onToday={offset !== 0 ? () => setOffset(0) : undefined}
              />
            </div>
            <div className="grid content-start gap-3 sm:grid-cols-3 lg:col-start-1 lg:row-start-2 lg:grid-cols-1">
              <ToolTile to="/prayer-times/calendar" icon={CalendarDays} section="lapis" title={ramadan ? t("prayer.ramadanTable") : t("prayer.monthly")} sub={t("prayer.thisMonth")} />
              <ToolTile to="/prayer-times/qibla" icon={Compass} section="green" title={t("prayer.qibla")} sub={place.name} />
              <ToolTile to="/prayer-times/log" icon={ListChecks} section="honey" title={t("log.title")} sub={t("log.tileSub")} />
            </div>
          </div>

          <RamadanCard className="mt-6" />

          {/* Settings: adhan and calculation, side by side on wide screens. */}
          <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
            {/* Adhan: the panel holds its own status, the five prayers, the voice and the reminders. */}
            <Part id="adhan" title={t("prayer.adhan")}>
              <AdhanSettings />
            </Part>

            {/* Calculation: collapsed by default, in the same card. */}
            <Part id="calc" title={t("prayer.calcSettings")}>
              <div className="rounded-[var(--r-lg)] border border-border bg-surface px-4 md:px-6">
                <h3 className="m-0">
                  <button
                    type="button"
                    className="flex min-h-16 w-full items-center justify-between gap-4 py-3 text-start"
                    aria-expanded={calcOpen}
                    aria-controls="calc-body"
                    onClick={() => setCalcOpen((o) => !o)}
                  >
                    <span>
                      <span className="block font-semibold text-text">{methodName(calc.method, lang)}</span>
                      <span className="mt-0.5 block text-[14px] font-normal text-text-2">{t("prayer.howCalculated")}</span>
                    </span>
                    <ChevronDown size={20} strokeWidth={1.5} className={`shrink-0 text-text-2 transition-transform ${calcOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                </h3>
                {calcOpen && (
                  <div id="calc-body" className="border-t border-border pt-4 pb-6">
                    <p className="text-[14px] leading-[1.7] text-text-2">{t("prayer.howCalculatedBody")}</p>
                    <CalcSettings />
                  </div>
                )}
              </div>
              <p className="mt-4 text-[13px] text-text-3">{t("prayer.privacyNote", { n: n(1) })}</p>
            </Part>
          </div>
        </>
      )}
    </section>
  );
}
