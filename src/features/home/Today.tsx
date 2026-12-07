import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Clock, HandHeart, LocateFixed, MapPin, Search, Target } from "lucide-react";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { usePrayerDay, useRemaining } from "@/features/prayer/usePrayerDay";
import { Countdown } from "@/features/prayer/Countdown";
import { useUi } from "@/components/ui/uiStore";
import { buttonClass } from "@/components/ui/Button";
import { Badge, CardLabel, ProgressBar, ProgressRing, Skeleton } from "@/components/ui/Display";
import { useSettings } from "@/features/settings/store";
import { useLibrary } from "@/features/library/store";
import { todayWird, khatmaPercent, useKhatma } from "@/features/library/khatma";
import { bundledCategory } from "@/features/adhkar/data";
import { useTodayCounts } from "@/features/adhkar/store";
import { useChapters, TOTAL_PAGES } from "@/lib/api/quran";
import { toMinutes, type TimingsMap } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { useIsMobile } from "@/lib/useIsMobile";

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
  const fajr = at("Fajr", 5 * 60);
  const dhuhr = at("Dhuhr", 12 * 60 + 30);
  const asr = at("Asr", 15 * 60 + 30);
  const maghrib = at("Maghrib", 18 * 60 + 30);
  const isha = at("Isha", 20 * 60);
  const greeting = now >= fajr && now < dhuhr ? "morning" : now >= dhuhr && now < maghrib ? "afternoon" : "evening";
  // Within 20 minutes after any of the five prayers.
  const afterPrayer = timings ? FIVE.some((k) => now >= toMinutes(timings[k]) && now < toMinutes(timings[k]) + 20) : false;
  return { now, fajr, dhuhr, asr, maghrib, isha, greeting, afterPrayer, timings };
}

/** Greeting, today's date (Gregorian · Hijri) and the city chip. */
export function Greeting() {
  const { t } = useTranslation();
  const { dates, place } = usePrayerDay();
  const { lang } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const { greeting } = useDayPhase();
  const d = new Date();
  const fmt = (opts: Intl.DateTimeFormatOptions, cal?: string) => {
    try {
      return new Intl.DateTimeFormat(`${lang}${cal ? `-u-ca-${cal}` : ""}`, opts).format(d);
    } catch {
      return "";
    }
  };
  const greg = fmt({ weekday: "long", day: "numeric", month: "long" });
  const hijri = dates?.hijri ?? fmt({ day: "numeric", month: "long", year: "numeric" }, "islamic-umalqura");
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="page-title">{t(`home.greeting_${greeting}`)}</h1>
        <p className="mt-1 text-[15px] text-text-2">
          {greg}
          <span aria-hidden="true"> · </span>
          {hijri}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setCityOpen(true)}
        data-section="prayer"
        className="press inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border border-border bg-surface ps-3 pe-2 text-[14px] text-text hover:bg-surface-2"
        aria-label={`${t("prayer.changeCity")}: ${place?.name ?? t("prayer.chooseCity")}`}
      >
        <MapPin size={16} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
        <span className="truncate">{place?.name ?? t("prayer.chooseCity")}</span>
        <ChevronDown size={16} strokeWidth={1.5} className="shrink-0 text-text-3" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Home's search box: phones open /search with the keyboard up; desktop opens the Ctrl K palette in place. */
export function HomeSearch() {
  const { t } = useTranslation();
  const mobile = useIsMobile();
  const navigate = useNavigate();
  const openPalette = useUi((s) => s.openPalette);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <button
      type="button"
      onClick={() => (mobile ? navigate("/search") : openPalette())}
      className="press mt-5 flex h-[52px] w-full items-center gap-3 rounded-[var(--r-md)] border border-border-input bg-surface px-4 text-start text-[16px] text-text-3 hover:bg-surface-2"
    >
      <Search size={20} strokeWidth={1.5} className="shrink-0 text-text-2" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{t("home.searchPlaceholder")}</span>
      {!mobile && (
        <kbd className="shrink-0 rounded-[6px] border border-border px-1.5 py-0.5 font-ui text-[12px]" dir="ltr">
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      )}
    </button>
  );
}

const CARD = "card flex min-w-0 flex-col p-4 md:p-5";

/** "Continue" arrow pointing in the reading direction. */
function Arrow() {
  const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
  return rtl ? <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" /> : <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />;
}
const CLICK = "press hover:border-border-strong";

/** A thin day line from Fajr to Isha: five labelled dots, the passed part in the accent, a marker at now. */
export function DayLine({ timings, now, current }: { timings: TimingsMap; now: number; current: string | null }) {
  const { t } = useTranslation();
  // Dots evenly spaced (so each sits over its label); the fill moves piecewise between consecutive prayers.
  const at = FIVE.map((k) => toMinutes(timings[k]));
  const pos = (m: number) => {
    if (m <= at[0]) return 0;
    if (m >= at[4]) return 100;
    const i = at.findIndex((v, j) => m >= v && m < at[j + 1]);
    return ((i + (m - at[i]) / (at[i + 1] - at[i])) / 4) * 100;
  };
  return (
    <div className="mt-auto pt-6" aria-hidden="true">
      <div className="relative mx-[10%] h-1 rounded-full bg-surface-3">
        <div className="absolute inset-y-0 start-0 rounded-full bg-accent" style={{ width: `${pos(now)}%` }} />
        {FIVE.map((k) => (
          <span
            key={k}
            className={`absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-surface rtl:translate-x-1/2 ltr:-translate-x-1/2 ${toMinutes(timings[k]) <= now ? "bg-accent" : "bg-border-strong"}`}
            style={{ insetInlineStart: `${(FIVE.indexOf(k) / 4) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-5 text-center text-[12px]">
        {FIVE.map((k) => (
          <span key={k} className={current === k ? "font-semibold text-accent" : "text-text-3"}>
            {current === k ? t("prayer.now") : t(`prayer.${k.toLowerCase()}`)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Next prayer (teal): name, time, countdown, and the day line. No city yet: set it here. */
export function NextPrayerCard() {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  const { place, q, next, nowMin } = usePrayerDay();
  const remaining = useRemaining();
  const timings = q.data?.timings;

  if (!place)
    return (
      <section className={CARD} data-section="prayer" aria-labelledby="np-h">
        <CardLabel icon={Clock}>{t("home.nextPrayer")}</CardLabel>
        <p id="np-h" className="mt-4 text-[length:var(--fs-heading)] font-semibold leading-snug">
          {geo.status === "locating" ? t("prayer.locating") : t("home.setCityPrompt")}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <button type="button" className={buttonClass("primary", "md")} onClick={geo.locate} disabled={geo.status === "locating"}>
            <LocateFixed size={18} strokeWidth={1.5} aria-hidden="true" />
            {t("prayer.useMyLocation")}
          </button>
          <button type="button" className={buttonClass("ghost", "md")} onClick={() => setCityOpen(true)}>
            {t("prayer.searchCity")}
          </button>
        </div>
        {geo.status === "denied" && <p className="mt-2 text-[14px] text-text-2">{t("prayer.geoBlocked")}</p>}
      </section>
    );

  if (q.isError && !q.data)
    return (
      <section className={CARD} data-section="prayer" role="alert">
        <CardLabel icon={Clock}>{t("home.nextPrayer")}</CardLabel>
        <p className="mt-4 text-text">{t("prayer.error")}</p>
        <button type="button" className={buttonClass("secondary", "sm", "mt-3 self-start")} onClick={() => q.refetch()}>
          {t("common.retry")}
        </button>
      </section>
    );

  // Ramadan: from Fajr the countdown targets Maghrib ("Iftar"); from Maghrib it targets Fajr ("Suhoor ends").
  let target = next?.key ?? null;
  let label = t("home.nextPrayer");
  let minutesLeft = next?.minutesLeft ?? 0;
  if (timings && isRamadan()) {
    const fajr = toMinutes(timings.Fajr);
    const maghrib = toMinutes(timings.Maghrib);
    if (nowMin >= fajr && nowMin < maghrib) {
      target = "Maghrib";
      label = t("home.iftar");
      minutesLeft = maghrib - nowMin;
    } else {
      target = "Fajr";
      label = t("home.suhoorEnds");
      minutesLeft = (fajr - nowMin + 1440) % 1440;
    }
  }
  // The prayer whose time it is now: the last one passed today.
  const current = timings ? ([...FIVE].reverse().find((k) => toMinutes(timings[k]) <= nowMin) ?? null) : null;

  return (
    <Link to="/prayer-times" className={`${CARD} ${CLICK}`} data-section="prayer">
      <CardLabel icon={Clock}>
        {label} · {place.name}
      </CardLabel>
      {timings && target ? (
        <>
          <p className="mt-3 text-[20px] font-semibold leading-tight text-text">{t(`prayer.${target.toLowerCase()}`)}</p>
          <p className="mt-1 text-[36px] font-semibold leading-none tabular-nums text-text">{formatClock(timings[target], clock, digits, lang)}</p>
          <p className="mt-2 text-[15px] text-text-2">
            {minutesLeft < 10 ? <Countdown timings={timings} tz={place.timezone} /> : remaining(minutesLeft)}
          </p>
          <DayLine timings={timings} now={nowMin} current={current} />
        </>
      ) : (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="mt-6 h-10 w-full" />
        </div>
      )}
    </Link>
  );
}

/** Continue reading (green): surah, ayah · juz · page, progress through the surah, Continue and Memorize. */
export function ContinueCard() {
  const { t } = useTranslation();
  const { n, lang, progress: of } = useNumber();
  const lastRead = useLibrary((s) => s.lastRead);
  const progress = useLibrary((s) => s.progress);
  const { data: chapters } = useChapters();
  const ch = lastRead ? chapters?.[lastRead.surah - 1] : null;

  if (!lastRead)
    return (
      <section className={CARD} data-section="quran" aria-labelledby="cr-h">
        <CardLabel icon={BookOpen}>{t("home.continue")}</CardLabel>
        <p id="cr-h" className="mt-3 text-[length:var(--fs-heading)] font-semibold leading-snug">
          {t("home.beginTitle")}
        </p>
        <p className="mt-1 text-[15px] text-text-2">{t("home.startHint")}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Link to="/surah/1" className={buttonClass("primary", "md")}>
            {t("home.beginFatiha")}
          </Link>
          <Link to="/quran" className={buttonClass("ghost", "md")}>
            {t("home.browseSurahs")}
          </Link>
        </div>
      </section>
    );

  const reached = progress[lastRead.surah] ?? lastRead.ayah;
  const total = ch?.verses_count ?? 0;
  const meta = [t("quran.ayahN", { n: n(lastRead.ayah) }), lastRead.juz ? t("home.juz", { n: n(lastRead.juz) }) : null, lastRead.page ? t("home.page", { n: n(lastRead.page) }) : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className={CARD} data-section="quran" aria-labelledby="cr-h">
      <CardLabel icon={BookOpen}>{t("home.continue")}</CardLabel>
      <p id="cr-h" className="mt-3 flex flex-wrap items-baseline gap-x-3">
        <span className="font-surah text-[30px] leading-[1.5] text-text" lang="ar" dir="rtl">
          {ch?.name_arabic ?? ""}
        </span>
        {lang !== "ar" && <span className="text-[16px] font-medium text-text-2">{ch?.name_simple}</span>}
      </p>
      <p className="text-[15px] text-text-2">{meta}</p>
      {total > 0 && (
        <div className="mt-4">
          <ProgressBar value={(reached / total) * 100} label={t("home.surahProgress")} />
          <p className="mt-1.5 text-[13px] tabular-nums text-text-3">{of(reached, total)}</p>
        </div>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Link to="/continue" className={buttonClass("primary", "md")}>
          {t("home.continueShort")}
        </Link>
        <Link to="/continue?memo=1" className={buttonClass("secondary", "md")}>
          {t("memo.tile")}
        </Link>
      </div>
    </section>
  );
}

type Slug = "morning" | "evening" | "sleep" | "waking";

/** Adhkar of the moment (plum): the category for the time of day, a progress ring, Continue or Start. */
export function AdhkarCard() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const counts = useTodayCounts();
  const { now, fajr, asr, isha, afterPrayer } = useDayPhase();

  const progressOf = (slug: "morning" | "evening") => {
    const items = bundledCategory(slug, lang, "").items;
    const done = items.filter((d) => (counts[`${slug}:${d.id}`] ?? 0) >= d.count).length;
    return { done, total: items.length, started: items.some((d) => (counts[`${slug}:${d.id}`] ?? 0) > 0) };
  };
  const morning = progressOf("morning");
  let slug: Slug = now >= fajr && now < asr ? "morning" : now >= asr && now < isha ? "evening" : "sleep";
  if (slug === "morning" && now < fajr + 30 && !morning.started) slug = "waking";
  const p = slug === "morning" ? morning : slug === "evening" ? progressOf("evening") : null;
  const finished = !!p && p.done >= p.total;
  const title = t(`adhkar.${slug}`);

  return (
    <section className={CARD} data-section="adhkar" aria-labelledby="ad-h">
      <CardLabel icon={HandHeart}>{t("home.adhkarLabel")}</CardLabel>
      <div className="mt-3 flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p id="ad-h" className="text-[20px] font-semibold leading-tight text-text">
            {finished ? t("home.adhkarDone", { name: title }) : title}
          </p>
          {finished && slug === "morning" && <p className="mt-1 text-[14px] text-text-2">{t("home.eveningAtAsr")}</p>}
        </div>
        {p && (
          <ProgressRing value={(p.done / p.total) * 100} size={48} label={title}>
            {finished ? <Check size={18} strokeWidth={2} className="text-accent" aria-hidden="true" /> : <span className="text-[12px]">{`${n(p.done)}/${n(p.total)}`}</span>}
          </ProgressRing>
        )}
      </div>
      <div className="mt-auto pt-4">
        {!finished && (
          <Link to={`/adhkar/${slug}`} className={buttonClass("primary", "md")}>
            {p && p.done > 0 ? t("home.continueShort") : t("home.startShort")}
          </Link>
        )}
        {afterPrayer && (
          <Link to="/adhkar/after-prayer" className="press mt-3 flex min-h-11 items-center justify-between gap-3 rounded-[var(--r-md)] bg-surface-2 px-3 text-[15px] text-text hover:bg-surface-3">
            {t("adhkar.afterPrayer")}
            <Badge>{t("prayer.now")}</Badge>
          </Link>
        )}
      </div>
    </section>
  );
}

/** Khatma (terracotta): today's pages, progress, days left. Desktop: a card; phones: a slim row when a plan exists. */
export function KhatmaCard({ slim = false }: { slim?: boolean }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const plan = useKhatma((s) => s.plan);
  if (!plan) {
    if (slim) return null;
    return (
      <section className={CARD} data-section="library" aria-labelledby="kh-h">
        <CardLabel icon={Target}>{t("library.khatma")}</CardLabel>
        <p id="kh-h" className="mt-3 text-[15px] text-text-2">
          {t("home.khatmaHint")}
        </p>
        <Link to="/library?tab=khatma" className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start text-[15px] font-medium text-accent hover:underline">
          {t("home.planKhatma")}
          <Arrow />
        </Link>
      </section>
    );
  }
  const w = todayWird(plan);
  const pct = khatmaPercent(plan);
  const pages = t("home.todayPages", { from: n(w.from), to: n(Math.min(w.to, TOTAL_PAGES)) });
  if (slim)
    return (
      <Link to="/library?tab=khatma" data-section="library" className={`card ${CLICK} mt-3 flex items-center gap-3 p-3`}>
        <Target size={20} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] text-text">{w.doneToday ? t("home.portionDone") : pages}</span>
          <ProgressBar value={pct} label={t("library.khatma")} className="mt-1.5" />
        </span>
        <span className="shrink-0 text-[13px] tabular-nums text-text-3">{t("home.khatmaMeta", { p: n(pct), d: n(w.daysLeft) })}</span>
      </Link>
    );
  return (
    <section className={CARD} data-section="library" aria-labelledby="kh-h">
      <CardLabel icon={Target}>{t("library.khatma")}</CardLabel>
      <p id="kh-h" className="mt-3 text-[18px] font-semibold text-text">
        {w.doneToday ? t("home.portionDone") : pages}
      </p>
      <ProgressBar value={pct} label={t("library.khatma")} className="mt-3" />
      <p className="mt-1.5 text-[13px] tabular-nums text-text-3">{t("home.khatmaMeta", { p: n(pct), d: n(w.daysLeft) })}</p>
      {!w.doneToday && (
        <Link to="/library?tab=khatma" className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start text-[15px] font-medium text-accent hover:underline">
          {t("home.readPortion")}
          <Arrow />
        </Link>
      )}
    </section>
  );
}
