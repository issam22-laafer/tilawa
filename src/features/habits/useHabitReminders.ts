import { useEffect } from "react";
import i18n from "@/lib/i18n";
import { toast } from "@/components/ui/Toast";
import { dayKey, dueReminders, remindKey } from "./logic";
import { habitName, useHabits } from "./store";

const KEY = "rahiquna-habits";
/** Pages that already show what is left of the day, and those of reading, where a late reminder would only cover the text. */
const QUIET = /^\/($|more|habits|prayer-times\/log|surah|juz|mushaf|continue)/;

/**
 * Habit reminders while the site is open: looked at on each tick of the adhan's clock and when the page is seen again.
 * `show` sends a notification, `open` goes to a page of the app (both from AdhanScheduler).
 */
export function useHabitReminders(tick: number, show: (title: string, body: string, url: string) => void, open: (url: string) => void) {
  useEffect(() => {
    const { habits, log, reminded } = useHabits.getState();
    if (!habits.some((h) => h.time)) return;
    // Another open tab may have reminded already, or ticked it.
    let other: { reminded?: string[]; log?: typeof log } = {};
    try {
      other = JSON.parse(localStorage.getItem(KEY) ?? "null")?.state ?? {};
    } catch {
      /* unreadable storage: this tab's own list still prevents repeats here */
    }
    const now = new Date();
    const day = dayKey(now);
    const told = [...new Set([...reminded, ...(other.reminded ?? [])])].filter((k) => k.startsWith(day));
    const list = dueReminders(habits, { ...log, [day]: [...(log[day] ?? []), ...(other.log?.[day] ?? [])] }, told, now);
    if (!list.length) return;
    useHabits.setState({ reminded: [...told, ...list.map((x) => remindKey(x.habit, day))] });

    const t = i18n.t;
    const visible = document.visibilityState === "visible";
    for (const { habit } of list.filter((x) => !x.late)) {
      const name = habitName(habit, t);
      show(name, t("habits.remindBody"), "/habits");
      if (visible) toast(name, { duration: 12_000, action: { label: t("habits.markDone"), run: () => useHabits.getState().markDone(day, habit.id) } });
    }
    // Missed while the site was closed or the device slept: one message for all of them.
    const late = list.filter((x) => x.late);
    if (!late.length || (visible && (QUIET.test(location.pathname) || location.search.includes("tab=habits")))) return;
    const text = t("habits.late", { names: new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(late.map((x) => habitName(x.habit, t))) });
    if (visible) toast(text, { duration: 10_000, action: { label: t("habits.open"), run: () => open("/habits") } });
    else show(t("habits.title"), text, "/habits");
  }, [tick, show, open]);
}
