import { useEffect, useState } from "react";
import { useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronDown, Compass, Download, Info, LocateFixed, MapPin } from "lucide-react";
import { ICON, IconButton } from "@/components/ui/IconButton";
import { IconBadge } from "@/components/ui/IconBadge";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { Group, Row } from "@/components/mobile/Grouped";
import { Button } from "@/components/ui/Button";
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
import { PageHeader, SectionHeader } from "@/components/ui/Page";
import { POPOVER } from "@/components/ui/menuStyle";

/** No saved place: the only thing to do is set one. */
function EmptyLocation() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  const msg =
    geo.status === "locating" ? t("prayer.locating") : geo.status === "denied" ? t("prayer.geoDenied") : geo.status === "unsupported" ? t("prayer.geoUnsupported") : null;
  return (
    <div className="card mt-6 max-w-[560px] p-6">
      <IconBadge icon={MapPin} size="lg" />
      <p className="mt-4 text-[17px]">{t("prayer.noLocation")}</p>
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
    <section className="page">
      <title>{`${t("nav.prayer")}${place ? ` · ${place.name}` : ""} | ${t("site.name")}`}</title>
      <meta name="description" content={t("prayer.metaDescription")} />
      <PageHeader title={<>{t("nav.prayer")}</>} />

      {!place && <EmptyLocation />}

      {place && (
        <>
          {/* Where and when: one card, with its two actions. */}
          <div className="card mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
            <IconBadge icon={MapPin} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-medium">
                {place.name}
                {place.country && <span className="font-normal text-muted"> · {place.country}</span>}
              </p>
              <p className="min-h-[1.5em] text-[13px] text-muted tabular-nums">{dates ? `${dates.greg} · ${dates.hijri}` : null}</p>
            </div>
            <div className="-me-2 flex items-center">
              <Button variant="ghost" size="sm" icon={<Pencil size={16} strokeWidth={1.75} />} onClick={() => setCityOpen(true)}>
                {t("prayer.change")}
              </Button>
              <IconButton label={t("prayer.useMyLocation")} onClick={geo.locate}>
                <LocateFixed size={18} strokeWidth={1.75} />
              </IconButton>
            </div>
            {geo.status === "locating" && <p className="w-full text-[13px] text-muted">{t("prayer.locating")}</p>}
            {geo.status === "denied" && <p className="w-full text-[13px] text-warn">{t("prayer.geoDenied")}</p>}
          </div>
          {others.length > 0 && (
            <ChipRow label={t("prayer.recent")} className="mt-3">
              {others.map((r) => (
                <Chip key={`${r.lat},${r.lng}`} size="sm" selected={false} onClick={() => setPlace({ ...r, source: "manual" })}>
                  {r.name}
                </Chip>
              ))}
            </ChipRow>
          )}

          {q.isError && !q.data && (
            <p className="mt-8 border-y border-rule py-6 text-error" role="alert">
              {t("prayer.error")}{" "}
              <Button size="sm" className="ms-2" onClick={() => q.refetch()}>
                {t("common.retry")}
              </Button>
            </p>
          )}

          {/* The next prayer, as on Home: name and time in the prayer hue, the live countdown beside it. */}
          <div className="hero-surface mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[24px] p-5">
            <div>
              <p className="text-[14px] text-muted">{t("prayer.next")}</p>
              {next && q.data ? (
                <p className="mt-1 font-display text-[34px] font-bold leading-tight text-accent sm:text-[40px]" aria-live="polite">
                  {t(`prayer.${next.key.toLowerCase()}`)}{" "}
                  <span className="font-ui text-[26px] font-medium tabular-nums sm:text-[30px]">{fmt(q.data.timings[next.key])}</span>
                </p>
              ) : (
                <div className="skeleton mt-1 h-[48px] w-48" />
              )}
            </div>
            {next && q.data && (
              <p className="text-[14px] text-muted">
                {t("prayer.remaining")} <Countdown timings={q.data.timings} tz={place.timezone} className="text-[22px] font-medium text-ink" />
              </p>
            )}
          </div>

          <PrayerCells timings={q.data?.timings} nowMin={nowMin} next={next} large bells />

          <dl className="card mt-3 grid grid-cols-3 gap-px overflow-hidden bg-rule">
            {extras.map((k) => (
              <div key={k} className="bg-surface px-3 py-3 sm:px-4">
                <dt className="text-[13px] text-muted">{t(`prayer.${k}`)}</dt>
                <dd className="mt-1 text-[17px] text-muted tabular-nums">{fmt(extraValue[k])}</dd>
              </div>
            ))}
          </dl>

          <Group>
            <Row icon={CalendarDays} title={t("prayer.monthly")} to="/prayer-times/calendar" />
            <Row icon={Compass} title={t("prayer.qibla")} to="/prayer-times/qibla" />
            {exportIcs && <Row icon={Download} title={t("prayer.exportIcsShort")} onClick={() => exportIcs(0)} chevron={false} />}
          </Group>

          <section id="adhan" aria-labelledby="adhan-h" className="mt-12">
            <SectionHeader id="adhan-h" title={t("prayer.adhan")} />
            <div className="card mt-3 px-5 [&>div>*:last-child]:border-b-0">
              <AdhanSettings perPrayer={false} />
            </div>
          </section>

          <section id="calc" aria-labelledby="calc-h" className="card mt-6 px-5">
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
                      <Popover.Content sideOffset={4} collisionPadding={12} className={`${POPOVER} max-w-sm text-[14px] leading-[1.7]`}>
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
