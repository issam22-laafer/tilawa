import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bell, CalendarDays, Check, ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ICON, IconButton } from "@/components/ui/IconButton";
import { haptic } from "@/lib/haptics";
import { useNumber } from "@/lib/format";
import { WEEK, useHabitFormat } from "./format";
import { Tile } from "./HabitStats";
import { best, isDone, isDue, monthCells, presetOf, rate, shiftDay, streak, type Habit } from "./logic";
import { useHabits, useToday } from "./store";

/** One habit: where to do it, how it is going, and its months, any past day of which can be corrected. */
export function HabitDetails({ h, onGo, onEdit }: { h: Habit; onGo: (to: string) => void; onEdit: () => void }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const fmt = useHabitFormat();
  const log = useHabits((s) => s.log);
  const today = useToday();
  const to = presetOf(h)?.to;
  const done = rate(h, log, today);
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 flex-wrap gap-x-5 gap-y-1 text-[15px] text-text-2 [&>span]:inline-flex [&>span]:items-center [&>span]:gap-2">
          <span>
            <CalendarDays size={16} strokeWidth={1.7} aria-hidden="true" />
            {fmt.days(h)}
          </span>
          {h.time && (
            <span>
              <Bell size={16} strokeWidth={1.7} aria-hidden="true" />
              <bdi>{fmt.time(h.time)}</bdi>
            </span>
          )}
        </p>
        <Button variant="secondary" size="sm" icon={<Pencil />} onClick={onEdit}>
          {t("habits.change")}
        </Button>
      </div>
      {to && !isDone(log, today, h.id) && (
        <Button variant="primary" size="lg" full className="mt-4" onClick={() => onGo(to)}>
          {t("habits.start")}
        </Button>
      )}

      <dl className="mt-4 grid grid-cols-3 gap-2">
        <Tile label={t("habits.current")}>{n(streak(h, log, today))}</Tile>
        <Tile label={t("habits.best")}>{n(best(h, log, today))}</Tile>
        <Tile label={t("habits.rate")}>{done ? <bdi>{fmt.percent(done.percent)}</bdi> : "—"}</Tile>
      </dl>

      <Month h={h} today={today} />
    </div>
  );
}

function Month({ h, today }: { h: Habit; today: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const fmt = useHabitFormat();
  const log = useHabits((s) => s.log);
  const toggle = useHabits((s) => s.toggle);
  const [month, setMonth] = useState(today.slice(0, 7));
  const cells = monthCells(`${month}-01`);
  const move = (by: 1 | -1) => setMonth(shiftDay(by > 0 ? cells.at(-1)! : `${month}-01`, by).slice(0, 7));
  const [Prev, Next] = lang === "ar" ? [ChevronRight, ChevronLeft] : [ChevronLeft, ChevronRight];
  return (
    <section aria-labelledby="habit-month" className="mt-5">
      <div className="flex items-center justify-between">
        <h3 id="habit-month" aria-live="polite" className="font-semibold text-text">
          {fmt.date(`${month}-01`, { month: "long", year: "numeric" })}
        </h3>
        <div className="-me-2 flex">
          <IconButton label={t("prayer.prevMonth")} onClick={() => move(-1)}>
            <Prev {...ICON} />
          </IconButton>
          <IconButton label={t("prayer.nextMonth")} disabled={month >= today.slice(0, 7)} onClick={() => move(1)}>
            <Next {...ICON} />
          </IconButton>
        </div>
      </div>
      <div className="mt-1 grid grid-cols-7 justify-items-center" aria-hidden="true">
        {WEEK.map((d) => (
          <span key={d} className="py-1 text-[13px] text-text-2">
            {fmt.dayName(d, "narrow")}
          </span>
        ))}
      </div>
      {/* As high as six weeks whatever the month, so the arrows above never move under the finger. */}
      <div className="min-h-[296px]">
      <div className="grid auto-rows-[44px] grid-cols-7 justify-items-center">
        {cells.map((day, i) => {
          if (!day) return <span key={i} />;
          const on = isDone(log, day, h.id);
          const open = day <= today && (on || isDue(h, day));
          return (
            <button
              key={day}
              type="button"
              disabled={!open}
              aria-pressed={on}
              aria-label={fmt.date(day, { weekday: "long", day: "numeric", month: "long" })}
              onClick={() => {
                haptic(on ? "light" : "success");
                toggle(day, h.id);
              }}
              className="press grid size-11 place-items-center rounded-full"
            >
              <span
                className={`grid size-9 place-items-center rounded-full text-[14px] tabular-nums ${on ? "bg-accent font-semibold text-on-accent" : open ? "bg-surface-2 text-text" : "text-text-3"} ${day === today ? "ring-2 ring-accent ring-offset-2 ring-offset-[var(--surface)]" : ""}`}
              >
                {n(Number(day.slice(8)))}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 flex items-center gap-2 text-[13px] text-text-2">
        <Check size={14} strokeWidth={2} className="shrink-0 text-accent" aria-hidden="true" />
        {t("habits.calendarHint")}
      </p>
      </div>
    </section>
  );
}
