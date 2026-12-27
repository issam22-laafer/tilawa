import { useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { ProgressRing } from "@/components/ui/Display";
import { useNumber } from "@/lib/format";
import { useHabitFormat } from "./format";
import { shiftDay, type Tally } from "./logic";

/** How far back a day can be corrected here. */
export const WEEK_DAYS = 28;

/** The last four weeks, today last, a week at a time and swiped for the earlier ones: each day is a ring that fills with what was done, and opens that day below. */
export function Week({ of, day, today, onPick }: { of: (day: string) => Tally; day: string; today: string; onPick: (day: string) => void }) {
  const { t } = useTranslation();
  const { n, progress } = useNumber();
  const fmt = useHabitFormat();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.scrollLeft = getComputedStyle(el).direction === "rtl" ? -el.scrollWidth : el.scrollWidth;
  }, [today]);
  return (
    <div className="@container overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
      <div ref={ref} role="group" aria-label={t("habits.lastDays")} className="flex snap-x overflow-x-auto overscroll-x-contain p-1.5 [scrollbar-width:none]">
      {Array.from({ length: WEEK_DAYS }, (_, i) => shiftDay(today, i + 1 - WEEK_DAYS)).map((d) => {
        const { done, due } = of(d);
        const full = due > 0 && done === due;
        const number = n(Number(d.slice(8)));
        return (
          <button
            key={d}
            type="button"
            aria-pressed={d === day}
            aria-label={`${fmt.date(d, { weekday: "long", day: "numeric", month: "long" })}${due ? `, ${progress(done, due)}` : ""}`}
            onClick={() => onPick(d)}
            className={`press flex w-[13.4%] shrink-0 snap-end @min-[560px]:w-[7.1%] flex-col items-center gap-1 rounded-[var(--r-md)] py-1.5 ${d === day ? "bg-surface-2" : "hover:bg-surface-2"}`}
          >
            <span className={`max-w-full truncate text-[13px] leading-[1.5] ${d === day ? "font-semibold text-text" : "text-text-2"}`}>{fmt.date(d, { weekday: "narrow" })}</span>
            {full ? (
              <span className="grid size-9 place-items-center rounded-full bg-accent text-[14px] font-semibold tabular-nums text-on-accent">{number}</span>
            ) : due ? (
              <ProgressRing size={36} stroke={3} value={(done / due) * 100} label={progress(done, due)}>
                <span className="text-[14px]">{number}</span>
              </ProgressRing>
            ) : (
              <span className="grid size-9 place-items-center text-[14px] tabular-nums text-text-2">{number}</span>
            )}
          </button>
        );
      })}
      </div>
    </div>
  );
}
