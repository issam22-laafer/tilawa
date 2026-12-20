import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Bell, CalendarDays, Compass, LocateFixed, MapPin } from "lucide-react";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { PrayerGrid } from "@/features/prayer/PrayerGrid";
import { useUi } from "@/components/ui/uiStore";
import { Button, buttonClass } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/Page";
import { useLibrary } from "@/features/library/store";
import { bundledCategory } from "@/features/adhkar/data";
import { useTodayCounts } from "@/features/adhkar/store";
import { useChapters } from "@/lib/api/quran";
import { toMinutes } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";
import { ProgressBar } from "@/components/ui/Display";

const FIVE = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

/** Is today in Ramadan (Umm al-Qura)? */
export function isRamadan(d = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric" }).format(d) === "9";
  } catch {
    return false;
  }
}

/** Where the day stands, from the prayer times (or the clock when there is no city yet). */
export function useDayPhase() {
  const { q, nowMin, place } = usePrayerDay(60_000);
  const timings = q.data?.timings;
  const now = place ? nowMin : new Date().getHours() * 60 + new Date().getMinutes();
  const at = (k: (typeof FIVE)[number], fallback: number) => (timings ? toMinutes(timings[k]) : fallback);
  return { now, fajr: at("Fajr", 5 * 60), dhuhr: at("Dhuhr", 12 * 60 + 30), asr: at("Asr", 15 * 60 + 30), maghrib: at("Maghrib", 18 * 60 + 30), isha: at("Isha", 20 * 60), timings };
}

/** "مواقيت الصلاة": h2 with the date line on the end side, the hairline grid of six times, then secondary buttons. */
export function PrayerSection() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  const { place, q, next, nowMin, dates } = usePrayerDay();
  const { digits } = useNumber();
  // "city · weekday date · Hijri" (the date in the city's own time zone).
  const weekday = (() => {
    try {
      return new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long", numberingSystem: digits, timeZone: place?.timezone }).format(new Date());
    } catch {
      return dates?.greg ?? "";
    }
  })();

  return (
    <section aria-labelledby="home-prayer-h" data-section="prayer">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <SectionHeader id="home-prayer-h" title={t("nav.prayer")} />
        {place && (
          <p className="text-[14px] text-text-2">
            {place.name}
            {dates && (
              <>
                {" · "}
                <bdi>{weekday}</bdi> · <bdi>{dates.hijri}</bdi>
              </>
            )}
          </p>
        )}
      </div>

      {!place ? (
        <div className="mt-4 border-y border-border py-6">
          <p className="text-text-2">{geo.status === "locating" ? t("prayer.locating") : t("home.setCityPrompt")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary" icon={<LocateFixed />} loading={geo.status === "locating"} onClick={geo.locate}>
              {t("prayer.useMyLocation")}
            </Button>
            <Button variant="secondary" icon={<MapPin />} onClick={() => setCityOpen(true)}>
              {t("prayer.chooseCity")}
            </Button>
          </div>
          {geo.status === "denied" && <p className="mt-2 text-[14px] text-text-2">{t("prayer.geoBlocked")}</p>}
        </div>
      ) : q.isError && !q.data ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-y border-border py-5" role="alert">
          <p className="text-danger">{t("prayer.error")}</p>
          <Button variant="secondary" size="sm" onClick={() => q.refetch()}>
            {t("common.retry")}
          </Button>
        </div>
      ) : (
        <div className="mt-4">
          <PrayerGrid timings={q.data?.timings} nowMin={nowMin} next={next} friday={new Date().getDay() === 5} />
        </div>
      )}

      {/* Phones: one line that scrolls sideways instead of wrapping onto two. */}
      <div className="tab-scroller mt-5 flex gap-2 max-md:-mx-[var(--page-pad)] max-md:overflow-x-auto max-md:px-[var(--page-pad)] md:flex-wrap [&>*]:shrink-0">
        {/* One hue each, as on the prayer page: lapis calendar, green qibla, honey adhan. */}
        <Link to="/prayer-times/calendar" data-section="lapis" className={buttonClass("tonal", "md")}>
          <CalendarDays />
          {t("prayer.monthly")}
        </Link>
        <Link to="/prayer-times/qibla" data-section="green" className={buttonClass("tonal", "md")}>
          <Compass />
          {t("prayer.qibla")}
        </Link>
        <Link to="/prayer-times#adhan" data-section="honey" className={buttonClass("tonal", "md")}>
          <Bell />
          {t("prayer.adhan")}
        </Link>
      </div>
    </section>
  );
}

/**
 * Continue reading | Adhkar: two soft panels side by side, each on its section's tint (green for reading,
 * plum for adhkar), so the two daily tasks are told apart by colour. Each: a label, an Amiri title, a detail
 * line and one action.
 */
export function ContinueAdhkarSplit() {
  const { t } = useTranslation();
  const { n, lang, progress: of } = useNumber();
  const lastRead = useLibrary((s) => s.readingMark ?? s.lastRead);
  const progress = useLibrary((s) => s.progress);
  const { data: chapters } = useChapters();
  const counts = useTodayCounts();
  const { now, fajr, asr, isha } = useDayPhase();
  const ch = lastRead ? chapters?.[lastRead.surah - 1] : chapters?.[0];

  const slug: "morning" | "evening" | "sleep" = now >= fajr && now < asr ? "morning" : now >= asr && now < isha ? "evening" : "sleep";
  const items = slug === "sleep" ? null : bundledCategory(slug, lang, "").items;
  const done = items ? items.filter((d) => (counts[`${slug}:${d.id}`] ?? 0) >= d.count).length : 0;
  const reached = lastRead ? (progress[lastRead.surah] ?? lastRead.ayah) : 0;

  // Side by side on phones too (smaller type and buttons), so both fit in one glance.
  const side = "flex min-w-0 flex-col items-start rounded-[var(--r-lg)] bg-accent-tint p-4 md:p-7";
  const title = "mt-1 w-full truncate font-display text-[22px] font-bold leading-snug text-text md:text-[30px]";
  // Two cards side by side on phones: a long label (French) wraps inside the card instead of spilling out.
  const btn = "mt-4 max-w-full max-md:whitespace-normal max-md:text-center max-md:leading-tight max-md:h-auto max-md:min-h-9 max-md:py-1.5 max-md:px-4 max-md:text-[14px] md:mt-5";
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4">
      <section className={side} data-section="quran" aria-labelledby="home-continue-h">
        <p className="text-[14px] text-text-2">{lastRead ? t("home.continue") : t("home.beginTitle")}</p>
        <h2 id="home-continue-h" className={title}>
          {ch ? (lang === "ar" ? `سورة ${ch.name_arabic}` : ch.name_simple) : " "}
        </h2>
        <p className="mt-1 text-[14px] text-text-2 md:text-[15px]">
          {lastRead && ch ? (
            <>
              {t("quran.ayahN", { n: n(lastRead.ayah) })} · <bdi>{of(reached, ch.verses_count)}</bdi>
            </>
          ) : (
            t("home.startHint")
          )}
        </p>
        {/* How far into the surah: the one number that matters here, as a bar. */}
        {lastRead && ch && <ProgressBar className="mt-3 w-full max-w-[220px]" value={(reached / ch.verses_count) * 100} label={of(reached, ch.verses_count)} />}
        <Link to={lastRead ? "/continue" : "/surah/1"} className={buttonClass("primary", "md", btn)}>
          {lastRead ? t("home.continue") : t("home.beginFatiha")}
        </Link>
      </section>
      <section className={side} data-section="adhkar" aria-labelledby="home-adhkar-h">
        <p className="text-[14px] text-text-2">{t("home.adhkarLabel")}</p>
        <h2 id="home-adhkar-h" className={title}>
          {t(`adhkar.${slug}`)}
        </h2>
        <p className="mt-1 text-[14px] text-text-2 md:text-[15px]">{items ? <bdi>{of(done, items.length)}</bdi> : t("adhkar.hisn")}</p>
        {items && <ProgressBar className="mt-3 w-full max-w-[220px]" value={(done / Math.max(1, items.length)) * 100} label={of(done, items.length)} />}
        <Link to={`/adhkar/${slug}`} className={buttonClass("secondary", "md", btn)}>
          {items && done >= items.length ? t("adhkar.doneToday") : t("home.startAdhkar")}
        </Link>
      </section>
    </div>
  );
}
