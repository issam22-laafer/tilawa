import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Bell, BellRing, CalendarPlus, Check, ChevronLeft, ChevronRight, Flame, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/Controls";
import { ProgressRing } from "@/components/ui/Display";
import { Sheet, afterClose } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { APP_SLUG } from "@/config/app";
import { BRAND } from "@/config/brand";
import { requestNotifications, useNotificationPermission } from "@/features/prayer/AdhanSettings";
import { useNumber } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { downloadFile } from "@/lib/prayer/ics";
import { useHabitFormat } from "./format";
import { HabitDetails } from "./HabitDetails";
import { HabitForm, type Draft } from "./HabitForm";
import { HabitPicker } from "./HabitPicker";
import { HabitStats } from "./HabitStats";
import { habitIcon } from "./icons";
import { EVERY_DAY, byTime, habitsIcs, habitsOn, isDone, isDue, shiftDay, streak, type Habit } from "./logic";
import { habitName, useHabits, useToday } from "./store";

/** What the one sheet shows. One for all, so Back on a phone closes it whatever it has turned into. */
type View = { kind: "details"; id: string } | { kind: "form"; draft: Draft } | { kind: "pick" } | { kind: "closed" };

/** The habits of a day to tick, the last seven days above them, and everything else one tap away (/habits, and a part of the Library). */
export function HabitTracker() {
  const { t } = useTranslation();
  const { progress } = useNumber();
  const fmt = useHabitFormat();
  const navigate = useNavigate();
  const { habits, log } = useHabits();
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked && picked > shiftDay(today, -7) ? picked : today;
  const [tab, setTab] = useState<"track" | "stats">("track");
  const [open, setOpen] = useState(false);
  // The last view stays while the sheet slides away.
  const [view, setView] = useState<View>({ kind: "pick" });
  const show = (v: View) => {
    setView(v);
    setOpen(true);
  };

  const list = habitsOn(habits, log, day);
  const others = day === today ? byTime(habits.filter((h) => !isDue(h, today))) : [];
  const done = list.filter((h) => isDone(log, day, h.id)).length;

  /** The tap that adds a habit is also what allows its reminders. */
  const allow = async (added: Habit[]) => {
    setOpen(false);
    if (!added.some((h) => h.time)) return;
    await requestNotifications();
    if (typeof Notification !== "undefined" && Notification.permission === "denied") toast(t("adhan.notificationsBlocked"), { duration: 8000 });
  };
  const remove = (h: Habit) => {
    const before = useHabits.getState();
    setOpen(false);
    before.remove(h.id);
    toast(t("habits.deleted", { name: habitName(h, t) }), { action: { label: t("common.undo"), run: () => useHabits.setState({ habits: before.habits, log: before.log }) } });
  };
  const own = () => show({ kind: "form", draft: { days: EVERY_DAY, time: "20:00" } });
  const shown = view.kind === "details" ? habits.find((h) => h.id === view.id) : undefined;

  return (
    <div className="@container">
      {habits.length === 0 ? (
        <>
          <h2 className="font-display text-[24px] font-bold text-text">{t("habits.pick")}</h2>
          <p className="mt-1 mb-4 text-[15px] leading-[1.6] text-text-2">{t("habits.pickHint")}</p>
          <HabitPicker onOwn={own} onAdded={(x) => void allow(x)} />
        </>
      ) : (
        <>
          <SegmentedControl
            stretch
            label={t("habits.title")}
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
            options={[
              { value: "track", label: t("habits.trackTab") },
              { value: "stats", label: t("habits.statsTab") },
            ]}
          />
          <div className="mt-4">
            {tab === "stats" ? <HabitStats onOpen={(h) => show({ kind: "details", id: h.id })} /> : (
              <div className="@min-[880px]:grid @min-[880px]:grid-cols-[minmax(0,1fr)_320px] @min-[880px]:items-start @min-[880px]:gap-8">
                <div>
                  <Week habits={habits} day={day} today={today} onPick={setPicked} />
                  <div className="mt-5 flex items-baseline justify-between gap-3">
                    <h2 className="font-display text-[22px] font-bold text-text">{day === today ? t("habits.todayTitle") : fmt.date(day, { weekday: "long", day: "numeric", month: "long" })}</h2>
                    {list.length > 0 && (
                      <p className="shrink-0 text-[14px] text-text-2" aria-live="polite">
                        <bdi>{progress(done, list.length)}</bdi>
                      </p>
                    )}
                  </div>
                  {day === today && list.length > 0 && done === list.length && (
                    <p className="mt-3 flex items-center gap-3 rounded-[var(--r-lg)] bg-accent-tint px-4 py-3 font-medium text-on-tint">
                      <Check size={20} strokeWidth={2.2} className="shrink-0 text-accent" aria-hidden="true" />
                      {t("habits.allDone")}
                    </p>
                  )}
                  {list.length > 0 ? <List habits={list} day={day} onOpen={(h) => show({ kind: "details", id: h.id })} /> : <p className="mt-3 rounded-[var(--r-lg)] border border-border bg-surface px-4 py-6 text-center text-text-2">{t(day === today ? "habits.noneToday" : "habits.noneDay")}</p>}
                  <Button variant="tonal" size="lg" full icon={<Plus />} className="mt-3" onClick={() => show({ kind: "pick" })}>
                    {t("habits.addMore")}
                  </Button>
                </div>
                <div className="@min-[880px]:[&>:first-child]:!mt-0">
                  {others.length > 0 && (
                    <section aria-labelledby="habits-others" className="mt-8">
                      <h2 id="habits-others" className="text-[15px] font-semibold text-text-2">
                        {t("habits.otherDays")}
                      </h2>
                      <List habits={others} onOpen={(h) => show({ kind: "details", id: h.id })} />
                    </section>
                  )}
                  {habits.some((h) => h.time) && <Reminders habits={habits} />}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <Sheet
        open={open && (view.kind !== "details" || !!shown)}
        onOpenChange={setOpen}
        variant="center"
        title={view.kind === "details" ? (shown ? habitName(shown, t) : "") : t(view.kind === "pick" ? "habits.addMore" : view.kind === "form" && view.draft.id ? "habits.edit" : "habits.add")}
      >
        {view.kind === "pick" && <HabitPicker inSheet onOwn={own} onAdded={(x) => void allow(x)} />}
        {view.kind === "form" && <HabitForm key={view.draft.id ?? "new"} draft={view.draft} onSaved={(h) => void allow([h])} onDelete={() => remove(view.draft as Habit)} />}
        {shown && (
          <HabitDetails
            key={shown.id}
            h={shown}
            onGo={(to) => {
              setOpen(false);
              afterClose(() => navigate(to));
            }}
            onEdit={() => show({ kind: "form", draft: shown })}
          />
        )}
      </Sheet>
    </div>
  );
}

/** The last seven days, today last: each a ring that fills with what was done, and opens that day below. */
function Week({ habits, day, today, onPick }: { habits: Habit[]; day: string; today: string; onPick: (day: string) => void }) {
  const { t } = useTranslation();
  const { n, progress } = useNumber();
  const fmt = useHabitFormat();
  const log = useHabits((s) => s.log);
  return (
    <div role="group" aria-label={t("habits.lastDays")} className="grid grid-cols-7 rounded-[var(--r-lg)] border border-border bg-surface p-1.5">
      {Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6)).map((d) => {
        const list = habitsOn(habits, log, d);
        const done = list.filter((h) => isDone(log, d, h.id)).length;
        const full = list.length > 0 && done === list.length;
        const number = n(Number(d.slice(8)));
        return (
          <button
            key={d}
            type="button"
            aria-pressed={d === day}
            aria-label={`${fmt.date(d, { weekday: "long", day: "numeric", month: "long" })}${list.length ? `, ${progress(done, list.length)}` : ""}`}
            onClick={() => onPick(d)}
            className={`press flex min-w-0 flex-col items-center gap-1 rounded-[var(--r-md)] py-1.5 ${d === day ? "bg-surface-2" : "hover:bg-surface-2"}`}
          >
            <span className={`max-w-full truncate text-[13px] leading-[1.5] ${d === day ? "font-semibold text-text" : "text-text-2"}`}>{fmt.date(d, { weekday: "narrow" })}</span>
            {full ? (
              <span className="grid size-9 place-items-center rounded-full bg-accent text-[14px] font-semibold tabular-nums text-on-accent">{number}</span>
            ) : list.length ? (
              <ProgressRing size={36} stroke={3} value={(done / list.length) * 100} label={progress(done, list.length)}>
                <span className="text-[14px]">{number}</span>
              </ProgressRing>
            ) : (
              <span className="grid size-9 place-items-center text-[14px] tabular-nums text-text-2">{number}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** One line for each habit: its name opens it, the circle at the end ticks it. Without a `day`, only the names. */
function List({ habits, day, onOpen }: { habits: Habit[]; day?: string; onOpen: (h: Habit) => void }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const fmt = useHabitFormat();
  const log = useHabits((s) => s.log);
  const toggle = useHabits((s) => s.toggle);
  const today = useToday();
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;
  return (
    <ul className="mt-3 overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
      {habits.map((h) => {
        const name = habitName(h, t);
        const on = !!day && isDone(log, day, h.id);
        const run = streak(h, log, today);
        const Icon = habitIcon(h);
        return (
          <li key={h.id} className="flex items-stretch border-b border-border last:border-b-0">
            <button type="button" aria-label={t("habits.details", { name })} onClick={() => onOpen(h)} className="press flex min-h-[68px] min-w-0 flex-1 items-center gap-3 py-2.5 ps-4 text-start hover:bg-surface-2">
              <Icon size={22} strokeWidth={1.6} className={`shrink-0 ${on ? "text-text-3" : "text-accent"}`} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className={`line-clamp-2 block break-words text-[16px] leading-snug font-medium ${on ? "text-text-2" : "text-text"}`}>{name}</span>
                {(h.time || run > 0 || !day) && (
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-text-2 [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1">
                    {!day && <span>{fmt.days(h)}</span>}
                    {h.time && (
                      <span>
                        <Bell size={13} strokeWidth={1.7} aria-hidden="true" />
                        <bdi>{fmt.time(h.time)}</bdi>
                      </span>
                    )}
                    {run > 0 && (
                      <span className="tabular-nums">
                        <Flame size={13} strokeWidth={1.9} className="text-accent" aria-hidden="true" />
                        {n(run)}
                      </span>
                    )}
                  </span>
                )}
              </span>
              {!day && <Chevron size={20} strokeWidth={1.6} className="me-4 shrink-0 text-text-3" aria-hidden="true" />}
            </button>
            {day && (
              <button
                type="button"
                aria-pressed={on}
                aria-label={name}
                onClick={() => {
                  haptic(on ? "light" : "success");
                  toggle(day, h.id);
                }}
                className="press group grid w-[72px] shrink-0 place-items-center"
              >
                <span
                  className={`grid size-9 place-items-center rounded-full border-2 transition-colors ${on ? "border-accent bg-accent text-on-accent" : "border-border-input text-transparent group-hover:border-accent"}`}
                  aria-hidden="true"
                >
                  <Check size={20} strokeWidth={3} />
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A site can only notify while it is open: the permission when it is missing, and the phone's calendar for the rest. */
function Reminders({ habits }: { habits: Habit[] }) {
  const { t } = useTranslation();
  const permission = useNotificationPermission();
  const [open, setOpen] = useState(false);
  const download = () => {
    setOpen(false);
    downloadFile(
      `${APP_SLUG}-habits.ics`,
      habitsIcs(habits, { name: (h) => habitName(h, t), calendar: `${t("habits.title")} · ${t("site.name")}`, brand: BRAND.nameLatin, domain: BRAND.domain, now: new Date() }),
      "text/calendar",
    );
  };
  return (
    <>
      {permission !== "granted" && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[var(--r-lg)] bg-surface-2 px-4 py-3">
          <p className="min-w-[12rem] flex-1 text-[15px] text-text">{permission === "denied" ? t("adhan.notificationsBlocked") : permission === "unsupported" ? t("adhan.noNotifications") : t("habits.permTitle")}</p>
          {permission === "default" && (
            <Button variant="primary" size="sm" icon={<BellRing />} onClick={() => void requestNotifications()}>
              {t("adhan.allow")}
            </Button>
          )}
        </div>
      )}
      <button type="button" onClick={() => setOpen(true)} className="press mt-4 inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-accent hover:underline">
        <CalendarPlus size={18} strokeWidth={1.7} className="shrink-0" aria-hidden="true" />
        {t("habits.closedTitle")}
      </button>
      <Sheet open={open} onOpenChange={setOpen} variant="center" title={t("habits.closedTitle")}>
        <p className="leading-[1.7] text-text-2">{t("habits.closedHint")}</p>
        <Button variant="primary" size="lg" full icon={<CalendarPlus />} className="mt-5" onClick={download}>
          {t("habits.closedButton")}
        </Button>
      </Sheet>
    </>
  );
}
