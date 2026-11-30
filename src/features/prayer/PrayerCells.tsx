import { useTranslation } from "react-i18next";
import { SIX, toMinutes, type NextPrayer, type TimingsMap } from "@/lib/api/prayer";
import { useSettings } from "@/features/settings/store";
import { formatClock, useNumber } from "@/lib/format";
import { useRemaining } from "./usePrayerDay";

/** The six times in ruled cells: past = muted, upcoming = ink, next = accent with a live line. */
export function PrayerCells({
  timings,
  nowMin,
  next,
  large = false,
}: {
  timings: TimingsMap | undefined;
  nowMin: number;
  next: NextPrayer | null;
  large?: boolean;
}) {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const remaining = useRemaining();

  return (
    <ol className="mt-5 grid grid-cols-3 gap-px border-y border-rule bg-rule md:grid-cols-6">
      {SIX.map((k) => {
        const time = timings?.[k];
        const isNext = next?.key === k;
        const past = time ? toMinutes(time) <= nowMin && !isNext : false;
        const tone = isNext ? "text-accent" : past ? "text-muted" : "text-ink";
        return (
          <li
            key={k}
            className={`bg-bg px-3 sm:px-4 ${large ? "py-7" : "py-5"} ${tone}`}
            aria-current={isNext ? "time" : undefined}
          >
            <div className={large ? "text-[15px]" : "text-[14px]"}>{t(`prayer.${k.toLowerCase()}`)}</div>
            {time ? (
              <div
                className={`mt-1 font-medium leading-tight tabular-nums ${large ? "text-[28px] sm:text-[34px]" : "text-[24px] sm:text-[28px]"}`}
              >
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
  );
}
