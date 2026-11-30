import { useEffect } from "react";
import { Link, useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Popover from "@radix-ui/react-popover";
import { Info } from "lucide-react";
import { ICON } from "@/components/ui/IconButton";
import { useUi } from "@/components/ui/uiStore";
import { useSettings } from "@/features/settings/store";
import { useLocation } from "@/features/prayer/locationStore";
import { usePrayerDay, useRemaining } from "@/features/prayer/usePrayerDay";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { PrayerCells } from "@/features/prayer/PrayerCells";
import { CalcSettings } from "@/features/prayer/CalcSettings";
import { AdhanSettings } from "@/features/prayer/AdhanSettings";
import { LocationPrompt } from "@/features/home/PrayerRow";
import { useCalcParams } from "@/lib/api/prayer";
import { methodName } from "@/lib/prayer/methods";
import { formatClock, useNumber } from "@/lib/format";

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
  const remaining = useRemaining();
  const { hash } = useRouterLocation();

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView();
  }, [hash]);

  const fmt = (v?: string) => (v ? formatClock(v, clock, digits, lang) : "—");
  const secondary = q.data
    ? [
        { k: "imsak", v: q.data.timings.Imsak },
        { k: "sunrise", v: q.data.timings.Sunrise },
        { k: "midnight", v: q.data.timings.Midnight },
        { k: "lastThird", v: q.data.timings.Lastthird },
      ]
    : [];

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.prayer")}${place ? ` · ${place.name}` : ""} | ${t("site.name")}`}</title>
      <meta name="description" content={t("prayer.metaDescription")} />
      <h1 className="font-display text-[26px] font-bold">{t("prayer.heading")}</h1>

      {place && (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[15px]">
          <span className="text-ink">{place.name}</span>
          {place.country && <span className="text-muted">{place.country}</span>}
          <button type="button" className="link" onClick={() => setCityOpen(true)}>
            {t("prayer.change")}
          </button>
          <button type="button" className="link" onClick={geo.locate}>
            {t("prayer.useMyLocation")}
          </button>
          {geo.status === "locating" && <span className="text-[13px] text-muted">{t("prayer.locating")}</span>}
          {geo.status === "denied" && <span className="text-[13px] text-error">{t("prayer.geoDenied")}</span>}
        </p>
      )}
      {place && (
        <p className="mt-1 min-h-[1.7em] text-[14px] text-muted">
          {dates ? `${dates.greg} · ${dates.hijri}` : null}
        </p>
      )}
      {place && recent.length > 1 && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          {t("prayer.recent")}:
          {recent
            .filter((r) => r.lat !== place.lat || r.lng !== place.lng)
            .map((r) => (
              <button key={`${r.lat},${r.lng}`} type="button" className="link" onClick={() => setPlace({ ...r, source: "manual" })}>
                {r.name}
              </button>
            ))}
        </p>
      )}

      {!place && <LocationPrompt />}

      {place && q.isError && !q.data && (
        <p className="mt-8 border-y border-rule py-6 text-error" role="alert">
          {t("prayer.error")}{" "}
          <button type="button" className="link" onClick={() => q.refetch()}>
            {t("common.retry")}
          </button>
        </p>
      )}

      {place && (
        <>
          <div className="mt-12" aria-live="polite">
            <p className="text-[14px] text-muted">{t("prayer.next")}</p>
            {next && q.data ? (
              <p className="mt-1 font-display text-[40px] font-bold leading-tight text-accent">
                {t(`prayer.${next.key.toLowerCase()}`)} <span className="font-ui text-[32px] font-medium tabular-nums">{fmt(q.data.timings[next.key])}</span>
              </p>
            ) : (
              <div className="skeleton mt-1 h-[50px] w-56" />
            )}
            <p className="mt-1 min-h-[1.7em] text-[16px]">{next ? remaining(next.minutesLeft) : null}</p>
          </div>

          <PrayerCells timings={q.data?.timings} nowMin={nowMin} next={next} large />

          <dl className="mt-8 grid grid-cols-2 gap-px border-y border-rule bg-rule sm:grid-cols-4">
            {(secondary.length ? secondary : [{ k: "imsak" }, { k: "sunrise" }, { k: "midnight" }, { k: "lastThird" }]).map((x) => (
              <div key={x.k} className="bg-bg px-4 py-4">
                <dt className="text-[13px] text-muted">{t(`prayer.${x.k}`)}</dt>
                <dd className="mt-1 text-[18px] text-muted tabular-nums">{"v" in x ? fmt(x.v) : "—"}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-6 flex flex-wrap items-center gap-x-2 text-[14px] text-muted">
            {t("prayer.methodLine", { name: methodName(calc.method, lang) })}
            <Popover.Root>
              <Popover.Trigger asChild>
                <button type="button" className="inline-flex h-8 w-8 items-center justify-center text-muted hover:text-ink" aria-label={t("prayer.howCalculated")}>
                  <Info {...ICON} size={16} />
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content sideOffset={4} collisionPadding={12} className="surface z-50 max-w-sm p-4 text-[14px] leading-[1.7]">
                  {t("prayer.howCalculatedBody")}
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </p>

          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
            <Link to="/prayer-times/calendar" className="link">
              {t("prayer.monthly")}
            </Link>
            <Link to="/prayer-times/qibla" className="link">
              {t("prayer.qibla")}
            </Link>
          </p>
        </>
      )}

      <div className="mt-[88px] grid gap-x-16 gap-y-[72px] lg:grid-cols-2">
        <section id="calc" aria-labelledby="calc-h" className="scroll-mt-8">
          <h2 id="calc-h" className="border-b border-rule pb-3 font-display text-[24px] font-bold">
            {t("prayer.calcSettings")}
          </h2>
          <CalcSettings />
        </section>
        <section id="adhan" aria-labelledby="adhan-h" className="scroll-mt-8">
          <h2 id="adhan-h" className="border-b border-rule pb-3 font-display text-[24px] font-bold">
            {t("prayer.adhan")}
          </h2>
          <AdhanSettings />
        </section>
      </div>
    </section>
  );
}
