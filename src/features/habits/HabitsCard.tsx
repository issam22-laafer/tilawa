import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, ListTodo } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { ProgressBar } from "@/components/ui/Display";
import { useNumber } from "@/lib/format";
import { habitsOn, isDone } from "./logic";
import { habitName, useHabits, useToday } from "./store";

/** Home: how many of today's habits are done and what is left, or where to start. */
export function HabitsCard({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { lang, progress, sep } = useNumber();
  const { habits, log } = useHabits();
  const today = useToday();
  const due = habitsOn(habits, log, today);
  const left = due.filter((h) => !isDone(log, today, h.id));
  const done = due.length - left.length;
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;
  return (
    <Link to="/habits" data-section="green" className={`press flex items-center gap-4 rounded-[var(--r-lg)] border border-border bg-surface p-4 hover:bg-surface-2 md:px-7 md:py-5 ${className}`}>
      <IconBadge icon={ListTodo} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text">
          {habits.length ? t("habits.title") : t("habits.homeStart")}
          {due.length > 0 && (
            <span className="font-normal text-text-2">
              {sep}
              <bdi>{progress(done, due.length)}</bdi>
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-[14px] text-text-2">
          {!habits.length ? t("habits.homeStartHint") : !due.length ? t("habits.noneToday") : left.length ? left.map((h) => habitName(h, t)).join(lang === "ar" ? "، " : ", ") : t("habits.allDone")}
        </span>
        {due.length > 0 && <ProgressBar className="mt-2.5" value={(done / due.length) * 100} label={progress(done, due.length)} />}
      </span>
      <Chevron size={20} strokeWidth={1.6} className="shrink-0 text-text-3" aria-hidden="true" />
    </Link>
  );
}
