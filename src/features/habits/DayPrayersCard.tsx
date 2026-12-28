import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, ListChecks } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { logKey, usePrayerLog } from "@/features/prayer/logStore";
import { FIVE } from "@/features/prayer/prayerStore";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { dayMinutes } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { rawatibOn } from "./logic";
import { fardOf, setFard, useHabits, useToday } from "./store";

/** The prayer times page: today's five prayers, ticked right here, and the way to their sunnah prayers and the other days. */
export function DayPrayersCard({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { lang, progress, sep } = useNumber();
  const { nawafil, fridayDhuhr } = useHabits();
  const days = usePrayerLog((s) => s.days);
  const { q, nowMin, date } = usePrayerDay(30_000);
  const phoneDay = useToday();
  // The day of the chosen city, as its times: the phone may be in another time zone.
  const today = date ? logKey(date) : phoneDay;
  const fard = fardOf(days, today);
  const sunnah = rawatibOn(nawafil, today, fridayDhuhr);
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;
  return (
    <div className={`rounded-[var(--r-lg)] border border-border bg-surface ${className}`}>
      <Link to="/prayer-times/log" className="press flex items-center gap-4 rounded-t-[inherit] px-4 pt-4 pb-2 hover:bg-surface-2">
        <IconBadge icon={ListChecks} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-text">{t("log.title")}</span>
          <span className="block text-[14px] leading-[1.6] text-text-2">
            {fard.length || sunnah.done ? `${t("nawafil.fardCount", { p: progress(fard.length, 5) })}${sep}${t("nawafil.sunnahCount", { p: progress(sunnah.done, sunnah.due) })}` : t("nawafil.start")}
          </span>
        </span>
        <Chevron size={20} strokeWidth={1.6} className="shrink-0 text-text-3" aria-hidden="true" />
      </Link>
      <div role="group" aria-label={t("nawafil.fard")} className="grid grid-cols-5 px-2 pb-2">
        {FIVE.map((k) => {
          const on = fard.includes(k);
          const name = t(k === "Dhuhr" && sunnah.keys.includes("jumua") ? "prayer.jumuah" : `prayer.${k.toLowerCase()}`);
          const ahead = !!q.data && dayMinutes(q.data.timings, k) > nowMin;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              onClick={() => {
                haptic(on ? "light" : "success");
                setFard(today, on ? fard.filter((x) => x !== k) : [...fard, k]);
              }}
              className="press group flex min-w-0 flex-col items-center gap-1.5 rounded-[12px] py-2"
            >
              <span className={`grid size-9 place-items-center rounded-full border-2 transition-colors ${on ? "border-accent bg-accent text-on-accent" : "border-border-input text-transparent group-hover:border-accent"}`} aria-hidden="true">
                <Check size={18} strokeWidth={3} />
              </span>
              <span className={`max-w-full truncate text-[12px] leading-tight ${ahead ? "text-text-2" : "text-text"}`}>{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
