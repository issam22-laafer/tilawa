import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { Button } from "@/components/ui/Button";
import { useSettings } from "@/features/settings/store";
import { SIX, dayMinutes, justCalled, type Moment, type NextPrayer, type TimingsMap } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { AdhanStateButton } from "./PrayerGrid";
import { Countdown } from "./Countdown";
import { useRemaining } from "./usePrayerDay";
import type { Prayer5 } from "./prayerStore";

/**
 * The hero of the prayer page: the next prayer, its time, a live countdown and how far the current interval has run
 * (from the last prayer to the next). One accent surface, so the eye lands here first.
 */
export function NextPrayerCard({
  around,
  next,
  date,
  extra,
}: {
  around: Moment[] | undefined;
  next: NextPrayer | null;
  date?: string;
  extra?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const fmt = (v: string) => formatClock(v, clock, digits, lang);

  // The interval now running: last of the five before now (yesterday's Isha before Fajr) → the next one.
  const pct = next ? Math.min(100, Math.max(0, 100 - (next.minutesLeft * 6_000_000) / (next.at - next.prev.at))) : 0;

  return (
    <section aria-labelledby="next-prayer-h" className="flex flex-col rounded-[var(--r-lg)] bg-accent-tint p-5 sm:p-6 md:p-7">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] font-medium text-accent">{t("prayer.next")}</p>
        {date && <p className="min-w-0 truncate text-[13px] text-text-2">{date}</p>}
      </div>
      {around && next ? (
        <>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
              <h2 id="next-prayer-h" className="font-display text-[30px] font-bold leading-tight text-accent md:text-[34px]">
                {t(`prayer.${next.key.toLowerCase()}`)}
              </h2>
              <bdi className="block font-display text-[52px] font-bold leading-none tabular-nums text-text md:text-[60px]">{fmt(next.time)}</bdi>
            </div>
            <div className="text-end">
              <p className="text-[13px] text-text-2">{t("prayer.remaining")}</p>
              <Countdown around={around} className="font-display text-[26px] font-semibold leading-tight text-text md:text-[30px]" />
            </div>
          </div>
          <div className="mt-5" aria-hidden="true">
            <div className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--accent)_16%,transparent)]">
              <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {/* For half an hour: the last adhan and the time gone since, ticking up as the other ticks down. */}
          {justCalled(next) && (
            <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 text-[15px] text-text-2">
              <span>
                {t("prayer.since", { name: t(`prayer.${next.prev.key.toLowerCase()}`) })} <bdi className="tabular-nums">({fmt(next.prev.time)})</bdi>
              </span>
              <Countdown around={around} since className="text-[17px] font-semibold text-text" />
            </p>
          )}
        </>
      ) : (
        <div className="mt-3" aria-hidden="true">
          <span className="skeleton block h-8 w-28" />
          <span className="skeleton mt-3 block h-12 w-44" />
          <span className="skeleton mt-6 block h-1.5 w-full" />
        </div>
      )}
      {extra}
    </section>
  );
}

/**
 * One day's six times as ruled rows (like the site's lists, no boxed card): name, time and the adhan bell on each row.
 * Today: past rows muted, the next one on the accent tint with the time left. A day switcher heads it; the night times close it.
 */
export function PrayerDayList({
  timings,
  nowMin,
  next,
  live,
  friday,
  dayLabel,
  hijri,
  onPrev,
  onNext,
  onToday,
  bells = true,
}: {
  timings: TimingsMap | undefined;
  nowMin: number;
  next: NextPrayer | null;
  live: boolean;
  friday: boolean;
  dayLabel: string;
  hijri: string;
  onPrev: () => void;
  onNext: () => void;
  onToday?: () => void;
  /** The adhan bells, which belong to the saved city: off on another city's page. */
  bells?: boolean;
}) {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const remaining = useRemaining();
  const fmt = (v?: string) => (v ? formatClock(v, clock, digits, lang) : "—");
  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;

  return (
    <section aria-label={t("prayer.heading")} className="border-y border-border">
      <div className="flex items-center gap-1 border-b border-border px-1.5 py-1.5">
        <IconButton label={t("prayer.prevDay")} onClick={onPrev}>
          <Prev size={20} strokeWidth={1.5} />
        </IconButton>
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="line-clamp-2 leading-snug text-balance text-[15px] font-semibold text-text">
            <bdi>{dayLabel}</bdi>
          </p>
          <p className="truncate text-[13px] text-text-2">
            <bdi>{hijri}</bdi>
          </p>
        </div>
        {onToday && (
          <Button variant="ghost" size="sm" onClick={onToday}>
            {t("prayer.today")}
          </Button>
        )}
        <IconButton label={t("prayer.nextDay")} onClick={onNext}>
          <Next size={20} strokeWidth={1.5} />
        </IconButton>
      </div>

      <ol>
        {SIX.map((k) => {
          const isNext = live && next?.key === k;
          // After Isha the next one is tomorrow's Fajr, at its own time.
          const time = isNext ? next?.time : timings?.[k];
          const past = live && !!time && !isNext && (!!next?.tomorrow || dayMinutes(timings!, k) <= nowMin);
          // The one just called: how long ago.
          const last = live && next?.prev.key === k && next.prev.day === 0 && justCalled(next);
          const name = k === "Dhuhr" && friday ? t("prayer.jumuah") : t(`prayer.${k.toLowerCase()}`);
          return (
            <li
              key={k}
              aria-current={isNext ? "time" : undefined}
              className={`relative flex min-h-16 items-center gap-3 border-b border-border ps-4 pe-1 last:border-b-0 ${isNext ? "bg-accent-tint before:absolute before:inset-y-0 before:start-0 before:w-1 before:bg-accent before:content-['']" : ""}`}
            >
              <span className="min-w-0 flex-1">
                <span className={`block text-[16px] ${isNext ? "font-semibold text-accent" : past ? "text-text-2" : "text-text"}`}>{name}</span>
                {isNext && next && <span className="block text-[13px] text-accent">{remaining(next.minutesLeft)}</span>}
                {last && <span className="block text-[13px] text-text-2">{remaining((next.prev.at - Date.now()) / 60_000)}</span>}
              </span>
              {time ? (
                <bdi className={`font-display text-[26px] font-bold tabular-nums ${isNext ? "text-accent" : past ? "text-text-2" : "text-text"}`}>
                  {fmt(time)}
                </bdi>
              ) : (
                <span className="skeleton block h-7 w-20" aria-hidden="true" />
              )}
              {!bells ? <span className="w-2 shrink-0" aria-hidden="true" /> : k === "Sunrise" ? <span className="w-11 shrink-0" aria-hidden="true" /> : <AdhanStateButton k={k as Prayer5} />}
            </li>
          );
        })}
      </ol>

      {/* The night's times: quieter, in one row under the day. */}
      <dl className="grid grid-cols-3 border-t border-border">
        {(
          [
            ["imsak", timings?.Imsak],
            ["midnight", timings?.Midnight],
            ["lastThird", timings?.Lastthird],
          ] as const
        ).map(([key, v]) => (
          <div key={key} className="border-e border-border px-3 py-3 text-center last:border-e-0">
            <dt className="text-[12px] text-text-2">{t(`prayer.${key}`)}</dt>
            <dd className="mt-0.5 text-[16px] font-semibold tabular-nums text-text">
              <bdi>{fmt(v)}</bdi>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
