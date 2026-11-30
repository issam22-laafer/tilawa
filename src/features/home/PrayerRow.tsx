import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { PrayerCells } from "@/features/prayer/PrayerCells";
import { useUi } from "@/components/ui/uiStore";
import { useNumber } from "@/lib/format";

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
      <p className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <span className="text-muted">{t("prayer.noLocation")}</span>
        <button type="button" className="link" onClick={geo.locate}>
          {t("prayer.useMyLocation")}
        </button>
        <button type="button" className="link" onClick={() => setCityOpen(true)}>
          {t("prayer.chooseCity")}
        </button>
      </p>
      {geoMessage && (
        <p className={`mt-2 text-[14px] ${geo.status === "locating" ? "text-muted" : "text-error"}`} role="status">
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
            <button type="button" className="link" onClick={() => setCityOpen(true)} title={t("prayer.change")}>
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
          <button type="button" className="link" onClick={() => q.refetch()}>
            {t("common.retry")}
          </button>
        </p>
      )}

      {place && !(q.isError && !q.data) && <PrayerCells timings={q.data?.timings} nowMin={nowMin} next={next} />}

      {place && (
        <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          <Link to="/prayer-times/calendar" className="link">
            {t("prayer.monthly")}
          </Link>
          <Link to="/prayer-times/qibla" className="link">
            {t("prayer.qibla")}
          </Link>
          <Link to="/prayer-times#adhan" className="link">
            {t("prayer.adhan")}
          </Link>
        </p>
      )}
    </section>
  );
}
