import { useEffect, useState } from "react";
import { Link, useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronDown, Compass, Download, Info, LocateFixed, MapPin } from "lucide-react";
import { ICON } from "@/components/ui/IconButton";
import { Button, buttonClass } from "@/components/ui/Button";
import { useUi } from "@/components/ui/uiStore";
import { useSettings } from "@/features/settings/store";
import { useLocation } from "@/features/prayer/locationStore";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { PrayerCells } from "@/features/prayer/PrayerCells";
import { CalcSettings } from "@/features/prayer/CalcSettings";
import { AdhanSettings, useIcsExport } from "@/features/prayer/AdhanSettings";
import { Countdown } from "@/features/prayer/Countdown";
import { useCalcParams } from "@/lib/api/prayer";
import { methodName } from "@/lib/prayer/methods";
import { formatClock, useNumber } from "@/lib/format";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/ui/Page";

/** No saved place: the only thing to do is set one. */
function EmptyLocation() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  const msg =
    geo.status === "locating" ? t("prayer.locating") : geo.status === "denied" ? t("prayer.geoDenied") : geo.status === "unsupported" ? t("prayer.geoUnsupported") : null;
  return (
    <div className="mt-10 max-w-[520px] border-y border-rule py-10">
      <p className="text-[17px]">{t("prayer.noLocation")}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="primary" icon={<LocateFixed size={18} strokeWidth={1.6} />} loading={geo.status === "locating"} onClick={geo.locate}>
          {t("prayer.useMyLocation")}
        </Button>
        <Button icon={<MapPin size={18} strokeWidth={1.6} />} onClick={() => setCityOpen(true)}>
          {t("prayer.chooseCity")}
        </Button>
      </div>
      {msg && (
        <p className={`mt-3 text-[14px] ${geo.status === "locating" ? "text-muted" : "text-warn"}`} role="status">
          {msg}
        </p>
      )}
      <p className="mt-6 text-[13px] leading-[1.8] text-muted">{t("prayer.privacyNote")}</p>
    </div>
  );
}

export default function PrayerTimes() {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const setCityOpen = useUi((s) => s.setCityOpen);
  const recent = useLocation((s) => s.recent);
  const setPlace = useLocation((s) => s.setPlace);
  const geo = useGeoLocate(lang);
  const { place, q, nowMin, next, dates } = usePrayerDay(15_000);
  const calc = useCalcParams(place);
  const exportIcs = useIcsExport();
  const { hash } = useRouterLocation();
  const [calcOpen, setCalcOpen] = useState(hash === "#calc");

  useEffect(() => {
    if (hash === "#calc") setCalcOpen(true);
    if (hash) requestAnimationFrame(() => document.querySelector(hash)?.scrollIntoView());
  }, [hash]);

  const fmt = (v?: string) => (v ? formatClock(v, clock, digits, lang) : "—");
  // Sunrise is already one of the six cells, so the extras are only the times that aren't.
  const extras = ["imsak", "midnight", "lastThird"] as const;
  const extraValue = { imsak: q.data?.timings.Imsak, midnight: q.data?.timings.Midnight, lastThird: q.data?.timings.Lastthird };
  const others = place ? recent.filter((r) => r.lat !== place.lat || r.lng !== place.lng) : [];

  return (
    <section className="pt-10 sm:pt-14">
      <title>{`${t("nav.prayer")}${place ? ` · ${place.name}` : ""} | ${t("site.name")}`}</title>
      <meta name="description" content={t("prayer.metaDescription")} />
      <PageHeader title={<>{t("prayer.heading")}</>} />

      {!place && <EmptyLocation />}

      {place && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
            <MapPin size={16} strokeWidth={1.6} className="text-muted" aria-hidden="true" />
            <span className="text-ink">{place.name}</span>
            {place.country && <span className="text-muted">{place.country}</span>}
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => setCityOpen(true)}>
              <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
              {t("prayer.change")}
            </button>
            <button type="button" className={buttonClass("ghost", "sm")} onClick={geo.locate}>
              <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" />
              {t("prayer.useMyLocation")}
            </button>
            {geo.status === "locating" && <span className="text-[13px] text-muted">{t("prayer.locating")}</span>}
            {geo.status === "denied" && <span className="text-[13px] text-warn">{t("prayer.geoDenied")}</span>}
          </div>
          {others.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
              {t("prayer.recent")}:
              {others.map((r) => (
                <button key={`${r.lat},${r.lng}`} type="button" className="press inline-flex h-8 items-center rounded-full border border-line px-3 text-[13px] text-ink hover:bg-ink/[.06]" onClick={() => setPlace({ ...r, source: "manual" })}>
                  {r.name}
                </button>
              ))}
            </p>
          )}
          <p className="mt-1 min-h-[1.7em] text-[14px] text-muted tabular-nums">{dates ? `${dates.greg} · ${dates.hijri}` : null}</p>

          {q.isError && !q.data && (
            <p className="mt-8 border-y border-rule py-6 text-error" role="alert">
              {t("prayer.error")}{" "}
              <Button size="sm" className="ms-2" onClick={() => q.refetch()}>
                {t("common.retry")}
              </Button>
            </p>
          )}

          <div className="mt-10">
            <p className="text-[14px] text-muted">{t("prayer.next")}</p>
            {next && q.data ? (
              <>
                <p className="mt-1 font-display text-[36px] font-bold leading-tight text-accent sm:text-[40px]" aria-live="polite">
                  {t(`prayer.${next.key.toLowerCase()}`)}{" "}
                  <span className="font-ui text-[28px] font-medium tabular-nums sm:text-[32px]">{fmt(q.data.timings[next.key])}</span>
                </p>
                <p className="mt-1 text-[16px] text-muted">
                  {t("prayer.remaining")} <Countdown timings={q.data.timings} tz={place.timezone} className="text-[18px] text-ink" />
                </p>
              </>
            ) : (
              <div className="skeleton mt-1 h-[74px] w-56" />
            )}
          </div>

          <PrayerCells timings={q.data?.timings} nowMin={nowMin} next={next} large bells />

          <dl className="mt-6 grid grid-cols-3 gap-px border-y border-rule bg-rule">
            {extras.map((k) => (
              <div key={k} className="bg-bg px-3 py-3 sm:px-4">
                <dt className="text-[13px] text-muted">{t(`prayer.${k}`)}</dt>
                <dd className="mt-1 text-[17px] text-muted tabular-nums">{fmt(extraValue[k])}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/prayer-times/calendar" className={buttonClass("secondary", "sm")}>
              <CalendarDays size={16} strokeWidth={1.6} aria-hidden="true" />
              {t("prayer.monthly")}
            </Link>
            <Link to="/prayer-times/qibla" className={buttonClass("secondary", "sm")}>
              <Compass size={16} strokeWidth={1.6} aria-hidden="true" />
              {t("prayer.qibla")}
            </Link>
            {exportIcs && (
              <Button size="sm" icon={<Download size={16} strokeWidth={1.6} />} onClick={() => exportIcs(0)}>
                {t("prayer.exportIcsShort")}
              </Button>
            )}
          </div>

          <section id="adhan" aria-labelledby="adhan-h" className="mt-16">
            <h2 id="adhan-h" className="border-b border-rule pb-3 font-display text-[22px] font-bold">
              {t("prayer.adhan")}
            </h2>
            <AdhanSettings perPrayer={false} />
          </section>

          <section id="calc" aria-labelledby="calc-h" className="mt-10 border-y border-rule">
            <h2 id="calc-h" className="m-0">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 py-4 text-start"
                aria-expanded={calcOpen}
                aria-controls="calc-body"
                onClick={() => setCalcOpen((o) => !o)}
              >
                <span>
                  <span className="block font-display text-[20px] font-bold">{t("prayer.calcSettings")}</span>
                  <span className="mt-1 block text-[14px] font-normal text-muted">{t("prayer.methodLine", { name: methodName(calc.method, lang) })}</span>
                </span>
                <ChevronDown size={20} strokeWidth={1.6} className={`shrink-0 text-muted transition-transform ${calcOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
            </h2>
            {calcOpen && (
              <div id="calc-body" className="pb-6">
                <p className="flex items-center gap-1 text-[14px] text-muted">
                  <Popover.Root>
                    <Popover.Trigger asChild>
                      <button type="button" className="inline-flex items-center gap-1.5 hover:text-ink">
                        <Info {...ICON} size={16} aria-hidden="true" />
                        {t("prayer.howCalculated")}
                      </button>
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Content sideOffset={4} collisionPadding={12} className="surface z-50 max-w-sm p-4 text-[14px] leading-[1.7]">
                        {t("prayer.howCalculatedBody")}
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                </p>
                <CalcSettings />
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
