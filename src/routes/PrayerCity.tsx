import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, MapPin } from "lucide-react";
import NotFound from "./NotFound";
import { Button } from "@/components/ui/Button";
import { BackLink, PageHeader, SectionHeader } from "@/components/ui/Page";
import { toast } from "@/components/ui/Toast";
import { CityGrid } from "@/features/prayer/CityLinks";
import { cityDay, cityMonth, cityTimings, cityYear, nearbyCities, pageCity, pageCityName, type PageCity } from "@/features/prayer/cityPages";
import { useLocation } from "@/features/prayer/locationStore";
import { MonthTable } from "@/features/prayer/MonthTable";
import { NextPrayerCard, PrayerDayList } from "@/features/prayer/PrayerDay";
import { shiftDate, useDayLabel } from "@/features/prayer/usePrayerDay";
import { useSettings } from "@/features/settings/store";
import { dateInZone, minutesInZone, momentsAround, nextPrayer, SIX } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { distanceKm, MAKKAH, qiblaBearing } from "@/lib/geo";
import { methodForCountry, methodName } from "@/lib/prayer/methods";
import { useNow } from "@/lib/useDebounced";

const parse = (date: string) => {
  const [d, m, y] = date.split("-").map(Number);
  return { y, m, d };
};

/** /prayer-times/casablanca: a city's times for anyone, whatever city they have saved. */
export default function PrayerCity() {
  const city = pageCity(useParams().city);
  return city ? <CityPage key={city.slug} city={city} /> : <NotFound />;
}

function CityPage({ city }: { city: PageCity }) {
  const { t } = useTranslation();
  const { digits, lang, n } = useNumber();
  const clock = useSettings((s) => s.clock);
  const saved = useLocation((s) => s.current);
  const setPlace = useLocation((s) => s.setPlace);
  const [offset, setOffset] = useState(0);
  useNow(15_000);

  const name = pageCityName(city, lang);
  const now = new Date();
  const today = dateInZone(city.tz, now);
  const shown = shiftDate(today, offset);
  const { y, m } = parse(today);
  const shownTimings = useMemo(() => cityTimings(city, parse(shown)), [city, shown]);
  const month = useMemo(() => cityMonth(city, y, m), [city, y, m]);
  const year = useMemo(() => cityYear(city, y, m), [city, y, m]);
  const near = useMemo(() => nearbyCities(city), [city]);
  const nowMin = minutesInZone(city.tz, now);
  const around = useMemo(() => momentsAround(parse(today), (day) => cityDay(city, day)), [city, today]);
  const next = nextPrayer(around, now.getTime());
  const { dayLabel, dayHijri, friday } = useDayLabel(shown, offset === 0, "MA");

  // Yours when it is the nearest listed city (a place found by GPS is never exactly on the city's own point).
  const away = saved ? distanceKm(saved.lat, saved.lng, city.lat, city.lng) : Infinity;
  const mine = !!saved && away < 25 && near.every((c) => distanceKm(saved.lat, saved.lng, c.lat, c.lng) > away);
  const deg = n(Math.round(qiblaBearing(city.lat, city.lng)));
  const km = Math.round(distanceKm(city.lat, city.lng, MAKKAH.lat, MAKKAH.lng) / 10) * 10;
  const monthName = (yy: number, mm: number, month: "long" | "short" = "long") =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-MA" : lang, { month, year: "numeric", numberingSystem: digits, timeZone: "UTC" }).format(Date.UTC(yy, mm - 1, 1));
  const facts: [string, string][] = [
    [t("prayerCity.factMethod"), methodName(methodForCountry(city.cc), lang)],
    [t("prayerCity.factQibla"), t("prayerCity.deg", { n: deg })],
    [t("prayerCity.factDistance"), t("prayerCity.km", { n: n(km) })],
  ];

  return (
    <section className="page mx-auto max-w-[var(--w-list)]">
      <title>{`${t("prayerCity.heading", { city: name })} · ${t("prayerCity.titleTail")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("prayerCity.metaDescription", { city: name, deg })} />
      <BackLink to="/prayer-times" label={t("nav.prayer")} />
      <PageHeader title={t("prayerCity.heading", { city: name })} />

      <div className="mt-1 min-h-10">
        {mine ? (
          <p className="inline-flex min-h-10 items-center gap-2 text-[14px] text-text-2">
            <Check size={18} strokeWidth={1.75} className="text-accent" aria-hidden="true" />
            {t("prayerCity.isMine")}
          </p>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            icon={<MapPin />}
            onClick={() => {
              setPlace({ name, countryCode: city.cc, lat: city.lat, lng: city.lng, timezone: city.tz, source: "manual" });
              toast(t("prayer.setFor", { city: name }));
            }}
          >
            {t("prayerCity.use")}
          </Button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-6">
        <NextPrayerCard around={around} next={next} />
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PrayerDayList
            timings={shownTimings}
            nowMin={nowMin}
            next={next}
            live={offset === 0}
            friday={friday}
            dayLabel={dayLabel}
            hijri={dayHijri}
            onPrev={() => setOffset((o) => o - 1)}
            onNext={() => setOffset((o) => o + 1)}
            onToday={offset !== 0 ? () => setOffset(0) : undefined}
            bells={false}
          />
        </div>
        {/* Desktop: under the next prayer, beside the day. Phones: after the day. */}
        <section aria-labelledby="city-facts" className="mt-8 lg:col-start-1 lg:row-start-2 lg:mt-4">
          <SectionHeader id="city-facts" title={t("prayerCity.facts", { city: name })} />
          <dl className="border-t border-border">
            {facts.map(([label, value]) => (
              <div key={label} className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-0.5 border-b border-border py-2.5">
                <dt className="text-[14px] text-text-2">{label}</dt>
                <dd className="text-[15px] font-medium text-text">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[14px] leading-[1.7] text-text-2">{t("prayerCity.note")}</p>
        </section>
      </div>

      <section aria-labelledby="city-month" className="mt-12 md:mt-16">
        <SectionHeader id="city-month" title={t("prayerCity.month", { city: name })} />
        <p className="-mt-1 text-[14px] text-text-2">{monthName(y, m)}</p>
        <MonthTable days={month} rows={month.length} today={today} />
      </section>

      <section aria-labelledby="city-year" className="mt-12 md:mt-16">
        <SectionHeader id="city-year" title={t("prayerCity.year")} />
        <p className="-mt-1 text-[14px] text-text-2">{t("prayerCity.yearIntro", { city: name })}</p>
        <div className="@container">
        <table className="mt-6 w-full table-fixed border-collapse border-b border-border text-[13px] tabular-nums sm:text-[14px] @max-[320px]:text-[11.5px] @max-[320px]:[&_th]:text-[10.5px]">
          <thead>
            <tr className="border-b border-border-strong text-[13px] text-text-2">
              <th scope="col" className="w-[22%] py-2.5 ps-3 text-start font-medium sm:ps-4">{t("prayerCity.monthCol")}</th>
              {SIX.map((k) => (
                <th key={k} scope="col" className="px-0.5 py-2.5 text-start font-medium sm:px-0">
                  <span className="sm:hidden">{t(`prayer.short_${k.toLowerCase()}`)}</span>
                  <span className="max-sm:hidden">{t(`prayer.${k.toLowerCase()}`)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {year.map((r) => (
              <tr key={`${r.y}-${r.m}`} className="border-b border-border last:border-b-0">
                <th scope="row" className="py-2.5 ps-3 text-start font-normal sm:ps-4">{monthName(r.y, r.m, lang === "ar" ? "long" : "short")}</th>
                {SIX.map((k) => (
                  <td key={k} className="px-0.5 py-2.5 sm:px-0">
                    <bdi className="whitespace-nowrap">
                      {formatClock(r.timings[k], clock, digits, lang).split(" ")[0]}
                      {clock === "12h" && <span className="max-sm:hidden">{` ${formatClock(r.timings[k], clock, digits, lang).split(" ")[1]}`}</span>}
                    </bdi>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <section aria-labelledby="city-near" className="mt-12 md:mt-16">
        <SectionHeader id="city-near" title={t("prayerCity.near")} more={{ to: "/prayer-times#cities-h", label: t("prayerCity.cities") }} />
        <CityGrid cities={near} />
      </section>
    </section>
  );
}
