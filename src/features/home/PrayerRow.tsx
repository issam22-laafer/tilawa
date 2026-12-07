import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { PrayerCells } from "@/features/prayer/PrayerCells";
import { useUi } from "@/components/ui/uiStore";
import { useNumber } from "@/lib/format";
import { buttonClass } from "@/components/ui/Button";
import { LocateFixed, MapPin } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { Countdown } from "@/features/prayer/Countdown";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { useSettings } from "@/features/settings/store";
import { hijriDate } from "@/lib/api/prayer";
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

/** Home's first block: greeting + dates, then the next prayer with a live countdown (or a one-line location prompt). */
export function PrayerRow() {
  const { t } = useTranslation();
  const { lang, digits } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const clock = useSettings((s) => s.clock);
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  const geo = useGeoLocate(lang);
  const { place, q, nowMin, next, dates } = usePrayerDay();
  // No location permission (or no GPS): fall back to picking a city.
  useEffect(() => {
    if (geo.status === "denied" || geo.status === "unsupported") setCityOpen(true);
  }, [geo.status, setCityOpen]);

  const d = new Date();
  const hijri = dates?.hijri ?? hijriDate(`${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`, hijriOffset, lang, digits);
  const timings = q.data?.timings;

  return (
    <section aria-labelledby="today-h" data-section="prayer">
      <p id="today-h" className="text-[14px] text-muted">
        <span className="font-semibold text-ink">{d.getHours() < 12 ? t("home.greetingMorning") : t("home.greetingEvening")}</span>
        <span aria-hidden="true"> · </span>
        {hijri}
        {dates && <span className="max-sm:hidden"> · {dates.greg}</span>}
      </p>

      {!place && (
        <div className="mt-3 flex items-center gap-3 card py-2 ps-4 pe-2">
          <MapPin size={18} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-[14px] leading-snug text-muted">{geo.status === "locating" ? t("prayer.locating") : t("home.setLocation")}</span>
          <button type="button" className={buttonClass("primary", "sm", "shrink-0")} onClick={geo.locate} disabled={geo.status === "locating"}>
            <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" />
            {t("home.locate")}
          </button>
        </div>
      )}

      {place && q.isError && !q.data && (
        <p className="mt-3 card p-4 text-error" role="alert">
          {t("prayer.error")}{" "}
          <button type="button" className={buttonClass("secondary", "sm", "ms-2")} onClick={() => q.refetch()}>
            {t("common.retry")}
          </button>
        </p>
      )}

      {place && !(q.isError && !q.data) && (
        <>
          <Link to="/prayer-times" className="hero-surface press mt-3 flex items-center gap-4 rounded-[24px] p-5 sm:px-8 sm:py-7">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] text-muted">
                {t("home.nextPrayer")} · {place.name}
              </span>
              {timings && next ? (
                <span className="flex items-baseline gap-2">
                  <span className="font-display text-[28px] font-bold leading-snug text-accent sm:text-[36px]">{t(`prayer.${next.key.toLowerCase()}`)}</span>
                  <span className="text-[18px] font-medium tabular-nums">{formatClock(timings[next.key], clock, digits, lang)}</span>
                </span>
              ) : (
                <span className="skeleton mt-1 block h-8 w-40" aria-hidden="true" />
              )}
            </span>
            {timings && <Countdown timings={timings} tz={place.timezone} className="shrink-0 text-[20px] font-medium text-ink sm:text-[30px]" />}
          </Link>
          {/* Wide screens have room for the whole day under the card. */}
          <div className="max-md:hidden">
            <PrayerCells timings={timings} nowMin={nowMin} next={next} />
          </div>
        </>
      )}
    </section>
  );
}
