import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { useUi } from "@/components/ui/uiStore";
import { useNumber } from "@/lib/format";
import { buttonClass } from "@/components/ui/Button";
import { Clock, LocateFixed, MapPin, Search } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { Countdown } from "@/features/prayer/Countdown";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { useSettings } from "@/features/settings/store";
import { hijriDate, SIX } from "@/lib/api/prayer";
import { formatClock } from "@/lib/format";

export function LocationPrompt() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  const geoMessage =
    geo.status === "locating"
      ? t("prayer.locating")
      : geo.status === "denied"
        ? t("prayer.geoDenied")
        : geo.status === "unsupported"
          ? t("prayer.geoUnsupported")
          : null;
  return (
    <div className="card mt-5 max-w-[560px] p-5 text-[16px]">
      <p className="flex items-center gap-3 text-muted">
        <IconBadge icon={MapPin} />
        {t("prayer.noLocation")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={buttonClass("primary", "sm")} onClick={geo.locate}>
          <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" />
          {t("prayer.useMyLocation")}
        </button>
        <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setCityOpen(true)}>
          <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
          {t("prayer.chooseCity")}
        </button>
      </div>
      {geoMessage && (
        <p className={`mt-2 text-[14px] ${geo.status === "locating" ? "text-muted" : "text-warn"}`} role="status">
          {geoMessage}
        </p>
      )}
    </div>
  );
}

/** Home's greeting: a large salutation, today's hijri and gregorian dates, and the one search box. */
export function Greeting() {
  const { t } = useTranslation();
  const { lang, digits } = useNumber();
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  const openPalette = useUi((s) => s.openPalette);
  const { dates } = usePrayerDay();
  const d = new Date();
  const hijri = dates?.hijri ?? hijriDate(`${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`, hijriOffset, lang, digits);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div>
        <h1 className="font-display text-[34px] font-bold leading-tight sm:text-[44px]">{d.getHours() < 12 ? t("home.greetingMorning") : t("home.greetingEvening")}</h1>
        <p className="mt-1 text-[15px] text-muted">
          {hijri}
          {dates && <span className="max-sm:hidden"> · {dates.greg}</span>}
        </p>
      </div>
      <button
        type="button"
        onClick={() => openPalette()}
        className="press flex h-12 w-full items-center gap-3 rounded-full border border-rule bg-surface px-5 text-[15px] text-muted shadow-[0_6px_20px_-14px_rgb(0_0_0/0.35)] hover:border-line hover:text-ink sm:w-80"
      >
        <Search size={18} strokeWidth={1.75} aria-hidden="true" />
        {t("hero.search")}
      </button>
    </div>
  );
}

const FIVE = SIX.filter((k) => k !== "Sunrise");

/**
 * The big prayer tile of Home's tile wall: next prayer, its time and a live countdown, then the day's
 * five prayers along the bottom (the next one lit). Without a location it asks for one.
 */
export function PrayerRow({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { lang, digits } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const clock = useSettings((s) => s.clock);
  const geo = useGeoLocate(lang);
  const { place, q, next } = usePrayerDay();
  // No location permission (or no GPS): fall back to picking a city.
  useEffect(() => {
    if (geo.status === "denied" || geo.status === "unsupported") setCityOpen(true);
  }, [geo.status, setCityOpen]);

  const timings = q.data?.timings;
  const tile = `hero-surface flex flex-col rounded-[28px] p-5 sm:p-7 ${className}`;

  if (!place)
    return (
      <section className={tile} data-section="prayer" aria-label={t("home.nextPrayer")}>
        <span className="hero-well h-11 w-11">
          <MapPin size={22} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="mt-auto pt-6 font-display text-[24px] font-bold leading-snug">{geo.status === "locating" ? t("prayer.locating") : t("home.setLocation")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={buttonClass("primary", "md")} onClick={geo.locate} disabled={geo.status === "locating"}>
            <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" />
            {t("home.locate")}
          </button>
          <button type="button" className={buttonClass("secondary", "md")} onClick={() => setCityOpen(true)}>
            <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
            {t("prayer.chooseCity")}
          </button>
        </div>
      </section>
    );

  if (q.isError && !q.data)
    return (
      <section className={tile} data-section="prayer" role="alert">
        <p className="mt-auto text-[16px]">{t("prayer.error")}</p>
        <button type="button" className={buttonClass("primary", "sm", "mt-3 self-start")} onClick={() => q.refetch()}>
          {t("common.retry")}
        </button>
      </section>
    );

  return (
    <Link to="/prayer-times" className={`press ${tile}`} data-section="prayer">
      <span className="flex items-center gap-3 text-[14px]">
        <span className="hero-well h-11 w-11">
          <Clock size={22} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="min-w-0 truncate">
          {t("home.nextPrayer")} · {place.name}
        </span>
      </span>
      <span className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        {timings && next ? (
          <span>
            <span className="block font-display text-[44px] font-bold leading-none sm:text-[56px]">{t(`prayer.${next.key.toLowerCase()}`)}</span>
            <span className="mt-2 block text-[18px] font-medium tabular-nums">{formatClock(timings[next.key], clock, digits, lang)}</span>
          </span>
        ) : (
          <span className="skeleton block h-12 w-40" aria-hidden="true" />
        )}
        {timings && <Countdown timings={timings} tz={place.timezone} className="text-[30px] font-semibold leading-none sm:text-[38px]" />}
      </span>
      <ol className="mt-auto grid grid-cols-5 gap-1 pt-6">
        {FIVE.map((k) => {
          const time = timings?.[k];
          const isNext = next?.key === k;
          return (
            <li
              key={k}
              aria-current={isNext ? "time" : undefined}
              className={`rounded-[14px] px-1 py-2 text-center ${isNext ? "bg-surface-2 font-semibold" : ""}`}
            >
              <span className="block truncate text-[12px] sm:text-[13px]">{t(`prayer.${k.toLowerCase()}`)}</span>
              <span className="mt-0.5 block text-[14px] font-medium tabular-nums sm:text-[16px]">{time ? formatClock(time, clock, digits, lang) : "–"}</span>
            </li>
          );
        })}
      </ol>
    </Link>
  );
}
