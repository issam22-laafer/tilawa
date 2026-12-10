import { useEffect, useState } from "react";
import { Link, useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BellRing, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Compass, Download, LocateFixed, MapPin } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { Button, buttonClass } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { PageHeader, SectionHeader } from "@/components/ui/Page";
import { useUi } from "@/components/ui/uiStore";
import { useSettings } from "@/features/settings/store";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { CalcSettings } from "@/features/prayer/CalcSettings";
import { AdhanSettings, useIcsExport } from "@/features/prayer/AdhanSettings";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { PrayerGrid } from "@/features/prayer/PrayerGrid";
import { isRamadan } from "@/features/home/Today";
import { dateInZone, hijriDate, toMinutes, useCalcParams, useTimings } from "@/lib/api/prayer";
import { methodName } from "@/lib/prayer/methods";
import { formatClock, useNumber } from "@/lib/format";
import { Note } from "@/components/ui/Display";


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

export default function PrayerTimes() {
  const { t } = useTranslation();
  const { digits, lang, n } = useNumber();
  const clock = useSettings((s) => s.clock);
  const setCityOpen = useUi((s) => s.setCityOpen);
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  const { place, q: todayQ, nowMin, next } = usePrayerDay(15_000);
  const calc = useCalcParams(place);
  const geo = useGeoLocate(lang);
  const exportIcs = useIcsExport();
  const { hash } = useRouterLocation();
  const [calcOpen, setCalcOpen] = useState(hash === "#calc");
  const [moreOpen, setMoreOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [, bump] = useState(0); // re-render after the notification permission changes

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
  const dayLabel = (() => {
    if (!dayDate) return "";
    const [dd, mm, yyyy] = dayDate.split("-").map(Number);
    let greg = dayDate;
    try {
      greg = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC", numberingSystem: digits }).format(Date.UTC(yyyy, mm - 1, dd));
    } catch {
      /* keep the raw date */
    }
    return `${greg} · ${hijriDate(dayDate, hijriOffset, lang, digits)}`;
  })();
  const friday = dayDate ? new Date(Date.UTC(+dayDate.slice(6), +dayDate.slice(3, 5) - 1, +dayDate.slice(0, 2))).getUTCDay() === 5 : false;
  const ramadan = isRamadan();
  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;

  return (
    <section className="page mx-auto max-w-[var(--w-list)]">
      <title>{`${t("nav.prayer")}${place ? ` · ${place.name}` : ""} · ${t("site.name")}`}</title>
      <meta name="description" content={t("prayer.metaDescription")} />
      <PageHeader title={t("nav.prayer")} />

      {!place && <EmptyLocation />}

      {place && (
        <>
          {/* Location line: city, country, then Change and Use my location; the method underneath jumps to #calc. */}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="min-w-0 text-[16px] text-text">
              {place.name}
              {place.country && <span className="text-text-2"> · {place.country}</span>}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" icon={<MapPin />} onClick={() => setCityOpen(true)}>
                {t("prayer.change")}
              </Button>
              <Button variant="secondary" size="sm" icon={<LocateFixed />} loading={geo.status === "locating"} onClick={geo.locate}>
                {t("prayer.useMyLocation")}
              </Button>
            </div>
            <a href="#calc" onClick={() => setCalcOpen(true)} className="link w-full text-[14px]">
              {methodName(calc.method, lang)}
            </a>
          </div>

          {todayQ.isError && !todayQ.data && (
            <div className="mt-6 flex flex-wrap items-center gap-3" role="alert">
              <p className="text-danger">{t("prayer.error")}</p>
              <Button variant="secondary" size="sm" onClick={() => todayQ.refetch()}>
                {t("common.retry")}
              </Button>
            </div>
          )}

          {/* Day selector, then the preview's hairline grid, larger here (Amiri 40px) with a bell in each cell. */}
          <div className="mt-8 flex items-center gap-1">
            <IconButton label={t("prayer.prevDay")} onClick={() => setOffset((o) => o - 1)}>
              <Prev size={20} strokeWidth={1.5} />
            </IconButton>
            <p className="min-w-0 flex-1 text-center text-[15px] leading-snug text-text [text-wrap:balance]" aria-live="polite">
              <bdi>{dayLabel}</bdi>
            </p>
            <IconButton label={t("prayer.nextDay")} onClick={() => setOffset((o) => o + 1)}>
              <Next size={20} strokeWidth={1.5} />
            </IconButton>
            {offset !== 0 && (
              <Button variant="ghost" size="sm" onClick={() => setOffset(0)}>
                {t("prayer.today")}
              </Button>
            )}
          </div>
          <div className="mt-3">
            <PrayerGrid timings={timings} nowMin={nowMin} next={next} live={offset === 0} large bells friday={friday} />
          </div>
          {ramadan && today && offset === 0 && (
            <p className="mt-3 text-[15px] text-accent">
              <bdi>
                {toMinutes(today.Fajr) <= nowMin && nowMin < toMinutes(today.Maghrib) ? t("prayer.iftarAt", { time: fmt(today.Maghrib) }) : t("prayer.suhoorAt", { time: fmt(today.Fajr) })}
              </bdi>
            </p>
          )}
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            aria-controls="more-times"
            className={buttonClass("ghost", "sm", "mt-3")}
          >
            {t("prayer.moreTimes")}
            <ChevronDown className={`transition-transform ${moreOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {moreOpen && (
            <dl id="more-times" className="ledger mt-2 grid-cols-3">
              {(
                [
                  ["imsak", timings?.Imsak],
                  ["midnight", timings?.Midnight],
                  ["lastThird", timings?.Lastthird],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="px-4 py-3">
                  <dt className="text-[14px] text-text-2">{t(`prayer.${k}`)}</dt>
                  <dd className="mt-0.5 font-display text-[24px] font-bold tabular-nums text-text">
                    <bdi>{fmt(v)}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {/* Tools: tonal buttons, one hue each (lapis calendar, green qibla, honey export) so they are told apart. */}
          <div className="mt-8 flex flex-wrap gap-2">
            <Link to="/prayer-times/calendar" data-section="lapis" className={buttonClass("tonal", "md")}>
              <CalendarDays />
              {ramadan ? t("prayer.ramadanTable") : t("prayer.monthly")}
            </Link>
            <Link to="/prayer-times/qibla" data-section="green" className={buttonClass("tonal", "md")}>
              <Compass />
              {t("prayer.qibla")}
            </Link>
            {exportIcs && (
              <Button variant="tonal" data-section="honey" icon={<Download />} onClick={() => exportIcs(0)}>
                {t("prayer.exportIcsShort")}
              </Button>
            )}
          </div>

          {/* 7. Adhan. */}
          <section id="adhan" aria-labelledby="adhan-h" className="mt-14 md:mt-20">
            <SectionHeader id="adhan-h" title={t("prayer.adhan")} />
            {/* The same note design for everything here, all on one edge: the call to allow notifications (or the
                warning that they are blocked), the honest limit, then the settings. */}
            {typeof Notification !== "undefined" && Notification.permission !== "granted" && (
              <Note tone={Notification.permission === "denied" ? "warning" : "tip"} icon={Notification.permission === "denied" ? undefined : BellRing} className="mt-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <span>{Notification.permission === "denied" ? t("adhan.blockedNote") : t("adhan.permissionCard")}</span>
                  {Notification.permission === "default" && (
                    <Button variant="primary" size="sm" onClick={() => void Notification.requestPermission().then(() => bump((x) => x + 1))}>
                      {t("adhan.allow")}
                    </Button>
                  )}
                </div>
              </Note>
            )}
            <Note className="mt-3">{t("adhan.honestNote")}</Note>
            <div className="mt-2">
              <AdhanSettings perPrayer={false} />
            </div>
          </section>

          {/* 6. Calculation. */}
          <section id="calc" aria-labelledby="calc-h" className="card mt-6 px-4 md:px-5">
            <h2 id="calc-h" className="m-0">
              <button
                type="button"
                className="flex min-h-16 w-full items-center justify-between gap-4 py-3 text-start"
                aria-expanded={calcOpen}
                aria-controls="calc-body"
                onClick={() => setCalcOpen((o) => !o)}
              >
                <span>
                  <span className="block text-[length:var(--fs-heading)] font-semibold">{t("prayer.calcSettings")}</span>
                  <span className="mt-0.5 block text-[14px] font-normal text-text-2">{t("prayer.methodLine", { name: methodName(calc.method, lang) })}</span>
                </span>
                <ChevronDown size={20} strokeWidth={1.5} className={`shrink-0 text-text-2 transition-transform ${calcOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
            </h2>
            {calcOpen && (
              <div id="calc-body" className="pb-6">
                <p className="text-[14px] leading-[1.7] text-text-3">{t("prayer.howCalculatedBody")}</p>
                <CalcSettings />
              </div>
            )}
          </section>
          <p className="mt-4 text-[13px] text-text-3">{t("prayer.privacyNote", { n: n(1) })}</p>
        </>
      )}
    </section>
  );
}
