import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { dateLang, formatClock, useNumber } from "@/lib/format";
import type { Habit } from "./logic";

/** From Monday, as the week runs in Morocco and France. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** The dates, weekdays and times of the habit pages, in the interface's language and digits. */
export function useHabitFormat() {
  const { t } = useTranslation();
  const { n, lang, digits } = useNumber();
  const clock = useSettings((s) => s.clock);
  const date = (day: string, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(dateLang(lang), { ...o, timeZone: "UTC", numberingSystem: digits }).format(new Date(`${day}T00:00:00Z`));
  /** 2024-01-07 was a Sunday. */
  const dayName = (d: number, weekday: "narrow" | "short" | "long") => date(`2024-01-${String(7 + d).padStart(2, "0")}`, { weekday });
  const time = (hhmm: string) => formatClock(hhmm, clock, digits, lang);
  const days = (h: Pick<Habit, "days">) =>
    h.days.length === 7 ? t("habits.everyDay") : new Intl.ListFormat(lang, { type: "unit", style: "short" }).format(WEEK.filter((d) => h.days.includes(d)).map((d) => dayName(d, h.days.length > 1 ? "short" : "long")));
  const range = (from: string, to: string) =>
    new Intl.DateTimeFormat(dateLang(lang), { day: "numeric", month: "long", timeZone: "UTC", numberingSystem: digits }).formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`));
  const percent = (v: number) => `${n(v)}${digits === "arab" ? "٪" : lang === "fr" ? "\u202f%" : "%"}`;
  return { date, dayName, time, days, range, percent };
}
