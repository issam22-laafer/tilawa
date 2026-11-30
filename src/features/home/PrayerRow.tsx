import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLocation } from "@/features/prayer/locationStore";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { useSettings } from "@/features/settings/store";
import { useUi } from "@/components/ui/uiStore";
import { dateInZone, minutesInZone, nextPrayer, SIX, toMinutes, useTimings, type Timings } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { useNow } from "@/lib/useDebounced";

const stripHarakat = (s: string) => s.replace(/[ً-ْٰ]/g, "");

export function useRemaining() {
  const { t } = useTranslation();
  const { n } = useNumber();
  return (mins: number) => {
    const whole = Math.floor(mins);
    if (whole < 60) return t("prayer.in", { d: t("prayer.minutes", { count: whole, n: n(whole) }) });
    return t("prayer.in", { d: t("prayer.hoursMinutes", { h: n(Math.floor(whole / 60)), m: n(whole % 60) }) });
  };
}

function useDates(data: Timings | undefined, tz: string | undefined, cc: string | undefined) {
  const { n, digits, lang } = useNumber();
  if (!data || !tz) return null;
  const [dd, mm, yyyy] = data.date.gregorian.date.split("-").map(Number);
  const locale = lang === "ar" ? (cc ? `ar-${cc}` : "ar") : lang;
  let greg: string;
  try {
    greg = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
      numberingSystem: digits,
      timeZone: "UTC",
    }).format(Date.UTC(yyyy, mm - 1, dd));
  } catch {
    greg = data.date.gregorian.date;
  }
  const h = data.date.hijri;
  const hijri =
    lang === "ar"
      ? `${n(Number(h.day))} ${stripHarakat(h.month.ar)} ${n(Number(h.year))}`
      : `${Number(h.day)} ${h.month.en} ${h.year} AH`;
  return { greg, hijri };
}

export function PrayerRow() {
  const { t } = useTranslation();
  const { lang, digits } = useNumber();
  const clock = useSettings((s) => s.clock);
  const place = useLocation((s) => s.current);
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  const now = useNow(20_000);
  const date = place ? dateInZone(place.timezone, now) : null;
  const q = useTimings(place, date);
  const dates = useDates(q.data, place?.timezone, place?.countryCode);
  const remaining = useRemaining();

  const nowMin = place ? minutesInZone(place.timezone, now) : 0;
  const next = q.data ? nextPrayer(q.data.timings, nowMin) : null;

  const geoMessage =
    geo.status === "locating"
      ? t("prayer.locating")
      : geo.status === "denied"
        ? t("prayer.geoDenied")
        : geo.status === "unsupported"
          ? t("prayer.geoUnsupported")
          : null;

  return (
    <section className="mt-[88px] sm:mt-[104px]" aria-labelledby="prayer-h">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <h2 id="prayer-h" className="font-display text-[26px] font-bold">
          {t("prayer.heading")}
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

      {!place && (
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
      )}

      {place && q.isError && !q.data && (
        <p className="mt-5 border-y border-rule py-6 text-error" role="alert">
          {t("prayer.error")}{" "}
          <button type="button" className="link" onClick={() => q.refetch()}>
            {t("common.retry")}
          </button>
        </p>
      )}

      {place && !q.isError && (
        <ol className="mt-5 grid grid-cols-3 gap-px border-y border-rule bg-rule md:grid-cols-6">
          {SIX.map((k) => {
            const time = q.data?.timings[k];
            const isNext = next?.key === k;
            const past = time ? toMinutes(time) <= nowMin && !isNext : false;
            const tone = isNext ? "text-accent" : past ? "text-muted" : "text-ink";
            return (
              <li key={k} className={`bg-bg px-3 py-5 sm:px-4 ${tone}`} aria-current={isNext ? "time" : undefined}>
                <div className="text-[14px]">{t(`prayer.${k.toLowerCase()}`)}</div>
                {time ? (
                  <div className="mt-1 text-[24px] font-medium leading-tight tabular-nums sm:text-[28px]">
                    {formatClock(time, clock, digits, lang)}
                  </div>
                ) : (
                  <div className="skeleton mt-2 h-7 w-20" aria-hidden="true" />
                )}
                <div className="mt-1 min-h-[1.4em] text-[13px]">{isNext && next ? remaining(next.minutesLeft) : null}</div>
              </li>
            );
          })}
        </ol>
      )}

      {place && (
        <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          <Link to="/prayer-times/calendar" className="link">
            {t("prayer.monthly")}
          </Link>
          <Link to="/prayer-times/qibla" className="link">
            {t("prayer.qibla")}
          </Link>
          <Link to="/settings#adhan" className="link">
            {t("prayer.adhan")}
          </Link>
        </p>
      )}
    </section>
  );
}
