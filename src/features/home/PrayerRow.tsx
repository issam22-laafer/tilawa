import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { PrayerCells } from "@/features/prayer/PrayerCells";
import { useUi } from "@/components/ui/uiStore";
import { useNumber } from "@/lib/format";
import { buttonClass } from "@/components/ui/Button";
import { Bell, CalendarDays, Compass, LocateFixed, MapPin } from "lucide-react";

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
    <div className="mt-5 border-y border-rule py-6 text-[16px]">
      <p className="text-muted">{t("prayer.noLocation")}</p>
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

export function PrayerRow() {
  const { t } = useTranslation();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const { place, q, nowMin, next, dates } = usePrayerDay();

  return (
    <section className="mt-[88px] sm:mt-[104px]" aria-labelledby="prayer-h">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <h2 id="prayer-h" className="font-display text-[26px] font-bold">
          <Link to="/prayer-times" className="hover:text-accent">
            {t("prayer.heading")}
          </Link>
        </h2>
        {place && (
          <p className="text-[14px] text-muted">
            <button type="button" className={buttonClass("ghost", "sm", "-ms-3")} onClick={() => setCityOpen(true)} title={t("prayer.change")}>
              <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
              {place.name}
            </button>
            {dates && (
              <>
                <span aria-hidden="true"> · </span>
                {dates.greg}
                <span aria-hidden="true"> · </span>
                {dates.hijri}
              </>
            )}
          </p>
        )}
      </div>

      {!place && <LocationPrompt />}

      {place && q.isError && !q.data && (
        <p className="mt-5 border-y border-rule py-6 text-error" role="alert">
          {t("prayer.error")}{" "}
          <button type="button" className={buttonClass("secondary", "sm", "ms-2")} onClick={() => q.refetch()}>
            {t("common.retry")}
          </button>
        </p>
      )}

      {place && !(q.isError && !q.data) && <PrayerCells timings={q.data?.timings} nowMin={nowMin} next={next} />}

      {place && (
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to="/prayer-times/calendar" className={buttonClass("secondary", "sm")}>
            <CalendarDays size={16} strokeWidth={1.75} aria-hidden="true" />
            {t("prayer.monthly")}
          </Link>
          <Link to="/prayer-times/qibla" className={buttonClass("secondary", "sm")}>
            <Compass size={16} strokeWidth={1.75} aria-hidden="true" />
            {t("prayer.qibla")}
          </Link>
          <Link to="/prayer-times#adhan" className={buttonClass("secondary", "sm")}>
            <Bell size={16} strokeWidth={1.75} aria-hidden="true" />
            {t("prayer.adhan")}
          </Link>
        </div>
      )}
    </section>
  );
}
