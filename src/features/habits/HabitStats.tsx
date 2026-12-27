import { useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@/components/ui/Controls";
import { useNumber } from "@/lib/format";
import { WEEK, useHabitFormat } from "./format";
import { habitIcon } from "./icons";
import { percent, stats, type Habit, type Tally } from "./logic";
import { habitName, useHabits, useToday } from "./store";

type Period = "7" | "30" | "90";
/** Days covered, and days in a column: three months are told by the week. */
const SPAN: Record<Period, [days: number, step: number]> = { "7": [7, 1], "30": [30, 1], "90": [91, 7] };

/** How the habits went: three numbers, then a chart over time, one of the habits and one of the weekdays. One colour: every bar is the same thing, the share that was done. */
export function HabitStats({ onOpen }: { onOpen: (h: Habit) => void }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const fmt = useHabitFormat();
  const { habits, log } = useHabits();
  const today = useToday();
  const [period, setPeriod] = useState<Period>("7");
  const [days, step] = SPAN[period];
  const s = stats(habits, log, today, days, step);
  const byHabit = habits
    .map((h) => ({ h, x: s.byHabit.get(h.id)! }))
    .filter(({ x }) => x.due > 0)
    .sort((a, b) => percent(b.x) - percent(a.x) || b.x.done - a.x.done);
  const top = Math.max(1, ...s.byWeekday.map(percent));
  const bestDay = WEEK.reduce((a, b) => (percent(s.byWeekday[b]) > percent(s.byWeekday[a]) ? b : a));

  return (
    <div className="@container">
      <SegmentedControl
        stretch
        size="sm"
        label={t("habits.period")}
        value={period}
        onChange={(v) => setPeriod(v as Period)}
        options={[
          { value: "7", label: t("habits.p7", { n: n(7) }) },
          { value: "30", label: t("habits.p30", { n: n(30) }) },
          { value: "90", label: t("habits.p90", { n: n(3) }) },
        ]}
      />
      {!s.all.done ? (
        <p className="mt-4 rounded-[var(--r-lg)] border border-border bg-surface px-5 py-8 text-center text-text-2">{t("habits.statsEmpty")}</p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-2">
            <Tile label={t("habits.rate")}>
              <bdi>{fmt.percent(percent(s.all))}</bdi>
            </Tile>
            <Tile label={t("habits.doneCount")}>{n(s.all.done)}</Tile>
            <Tile label={t("habits.fullDays")}>{n(s.full)}</Tile>
          </dl>
          <div className="mt-3 grid items-start gap-3 @min-[880px]:grid-cols-2 @min-[880px]:grid-rows-[auto_1fr]">
            <Timeline key={period} columns={s.columns} period={period} />
            <Panel title={t("habits.byHabit")} className="@min-[880px]:row-span-2">
              <ul className="-mx-2 mt-2">
                {byHabit.map(({ h, x }) => {
                  const Icon = habitIcon(h);
                  return (
                    <li key={h.id}>
                      <button type="button" onClick={() => onOpen(h)} className="press grid min-h-14 w-full grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-[var(--r-md)] p-2 text-start hover:bg-surface-2">
                        <Icon size={20} strokeWidth={1.6} className="row-span-2 text-accent" aria-hidden="true" />
                        <span className="truncate text-[15px] text-text">{habitName(h, t)}</span>
                        <bdi className="text-[14px] font-medium tabular-nums text-text">{fmt.percent(percent(x))}</bdi>
                        <span className="col-span-2 h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
                          <span className="block h-full rounded-e-[4px] bg-accent transition-[width] duration-[var(--dur-base)]" style={{ width: `${percent(x)}%` }} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
            {period !== "7" && (
              <Panel title={t("habits.byWeekday")} note={t("habits.bestDay", { day: fmt.dayName(bestDay, "long") })}>
                <ul className="mt-4 grid grid-cols-7 gap-1">
                  {WEEK.map((d) => {
                    const x = s.byWeekday[d];
                    return (
                      <li key={d} className="flex min-w-0 flex-col items-center" aria-label={`${fmt.dayName(d, "long")}: ${x.due ? fmt.percent(percent(x)) : "—"}`}>
                        {/* Every value on its column, the tallest filling the height: seven of them need no axis. */}
                        <span className="flex h-[132px] w-full flex-col items-center justify-end border-b border-border-strong" aria-hidden="true">
                          <bdi className="mb-1 text-[13px] tabular-nums text-text-2">{x.due ? fmt.percent(percent(x)) : "—"}</bdi>
                          <Bar x={x} max={(104 * 100) / top} className="w-6 max-w-full" />
                        </span>
                        <span className="mt-1.5 text-[13px] text-text-2" aria-hidden="true">
                          {fmt.dayName(d, "narrow")}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** A column from the baseline up; missed altogether, a stub says there was something to do. */
function Bar({ x, max, className, dim = false }: { x: Tally; max: number; className: string; dim?: boolean }) {
  if (!x.due) return null;
  return <span className={`block shrink-0 rounded-t-[4px] transition-[height,opacity] duration-[var(--dur-base)] ${x.done ? "bg-accent" : "bg-border-strong"} ${dim && x.done ? "opacity-40" : ""} ${className}`} style={{ height: Math.max(3, (max * percent(x)) / 100) }} />;
}

const PLOT = 132;

/** The share done each day (or week). The line under the title reads out the chosen column. */
function Timeline({ columns, period }: { columns: ({ from: string; to: string } & Tally)[]; period: Period }) {
  const { t } = useTranslation();
  const { progress, sep } = useNumber();
  const fmt = useHabitFormat();
  const [at, setAt] = useState<number | null>(null);
  const last = columns.length - 1;
  const name = (c: (typeof columns)[number]) => (c.from === c.to ? fmt.date(c.from, { weekday: "long", day: "numeric", month: "long" }) : fmt.range(c.from, c.to));
  const read = (c: (typeof columns)[number]) => `${name(c)}${sep}${c.due ? `${progress(c.done, c.due)} (${fmt.percent(percent(c))})` : c.from === c.to ? t("habits.noneDay") : "—"}`;
  // Counted back from today, so today always has its label.
  const label = (i: number) =>
    period === "7" ? fmt.date(columns[i].to, { weekday: "narrow" }) : (last - i) % (period === "30" ? 7 : 4) === 0 ? fmt.date(columns[i].to, period === "30" ? { day: "numeric" } : { day: "numeric", month: "short" }) : "";
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const forward = document.documentElement.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = Math.max(0, Math.min(last, (at ?? last) + (e.key === forward ? 1 : -1)));
    setAt(next);
    (e.currentTarget.children[next] as HTMLElement).focus();
  };
  return (
    <Panel title={t(period === "90" ? "habits.byWeek" : "habits.byDay")} note={at == null ? t("habits.chartHint") : read(columns[at])}>
      <div className="mt-5 flex gap-2">
        <div className="relative min-w-0 flex-1" style={{ height: PLOT + 26 }}>
          {[0, 50, 100].map((v) => (
            <span key={v} className={`absolute inset-x-0 border-t ${v ? "border-border" : "border-border-strong"}`} style={{ top: PLOT * (1 - v / 100) }} aria-hidden="true" />
          ))}
          <div role="group" aria-label={t(period === "90" ? "habits.byWeek" : "habits.byDay")} className="absolute inset-0 flex" onKeyDown={onKey} onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}>
            {columns.map((c, i) => (
              <button
                key={c.to}
                type="button"
                tabIndex={i === (at ?? last) ? 0 : -1}
                aria-label={read(c)}
                onClick={() => setAt(i)}
                onFocus={() => setAt(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)}
                className="relative flex min-w-0 flex-1 flex-col items-center outline-offset-0"
              >
                <span className="flex w-full items-end justify-center px-px" style={{ height: PLOT }}>
                  <Bar x={c} max={PLOT} className="w-full max-w-6" dim={at != null && at !== i} />
                </span>
                <span className={`absolute top-full mt-[-22px] whitespace-nowrap text-[13px] tabular-nums ${at === i ? "font-semibold text-text" : "text-text-2"}`}>{label(i)}</span>
              </button>
            ))}
          </div>
        </div>
        {/* The scale, at the end side where the latest days are read. */}
        <div className="relative w-10 shrink-0 text-[12px] tabular-nums text-text-2" aria-hidden="true">
          {[0, 50, 100].map((v) => (
            <bdi key={v} className="absolute start-0 -translate-y-1/2 leading-none" style={{ top: PLOT * (1 - v / 100) }}>
              {fmt.percent(v)}
            </bdi>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function Panel({ title, note, className = "", children }: { title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={`min-w-0 rounded-[var(--r-lg)] border border-border bg-surface p-4 ${className}`}>
      <h3 className="font-semibold text-text">{title}</h3>
      {note && (
        <p className="mt-0.5 min-h-5 text-[14px] leading-snug text-text-2" aria-live="polite">
          {note}
        </p>
      )}
      {children}
    </section>
  );
}

export function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse justify-end rounded-[var(--r-md)] bg-surface-2 px-2 py-3 text-center">
      <dt className="mt-1 text-[13px] leading-snug text-text-2">{label}</dt>
      <dd className="text-[24px] leading-none font-semibold text-text">{children}</dd>
    </div>
  );
}
