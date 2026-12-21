import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { hijriDate, SIX, type CalendarDay } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { usePrayerSettings } from "./prayerStore";

/** A month of prayer times, one row a day (today and Fridays marked). `rows` placeholders hold the height until `days` come. */
export function MonthTable({ days, rows, today }: { days: CalendarDay[] | undefined; rows: number; today: string }) {
  const { t } = useTranslation();
  const { n, digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  return (
    <div className="mt-6 overflow-clip border-b border-border print:border-0">
      {/* Phones: Hijri date sits under the day so all six times fit without sideways scrolling. */}
      <table className="w-full table-fixed border-collapse text-[13px] tabular-nums sm:table-auto sm:text-[14px]">
        <thead>
          <tr className="border-b border-border-strong text-start text-[13px] text-text-2 sm:text-[13px] [&>th]:sticky [&>th]:top-[var(--header-h,0px)] [&>th]:z-10 [&>th]:bg-surface">
            <th className="w-12 py-2.5 ps-3 text-start font-medium sm:w-auto sm:ps-4">{t("prayer.day")}</th>
            <th className="hidden py-2.5 text-start font-medium sm:table-cell">{t("prayer.hijri")}</th>
            {SIX.map((k) => (
              <th key={k} className="px-0.5 py-2.5 text-start align-bottom font-medium leading-tight sm:px-0">
                <span className="sm:hidden">{t(`prayer.short_${k.toLowerCase()}`)}</span>
                <span className="max-sm:hidden">{t(`prayer.${k.toLowerCase()}`)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* One placeholder row per day of the month: 10 rows grew to 31 when the data came (layout shift). */}
          {!days &&
            Array.from({ length: rows }, (_, i) => (
              <tr key={i} className="border-b border-border">
                <td colSpan={8} className="py-3">
                  <div className="skeleton h-4 w-full" />
                </td>
              </tr>
            ))}
          {days?.map((d) => {
            const isToday = d.date.gregorian.date === today;
            const [dd, mm, yy] = d.date.gregorian.date.split("-").map(Number);
            const friday = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay() === 5;
            return (
              <tr
                key={d.date.gregorian.date}
                className={`border-b border-border last:border-b-0 ${isToday ? "bg-accent-tint font-semibold" : friday ? "bg-surface-2" : ""}`}
                aria-current={isToday ? "date" : undefined}
              >
                <td className="py-2.5 ps-3 align-top sm:ps-4">
                  {n(Number(d.date.gregorian.day))}
                  <span className={`block text-[13px] leading-tight sm:hidden ${isToday ? "" : "text-text-2"}`}>
                    {hijriDate(d.date.gregorian.date, hijriOffset, lang, digits).split(" ").slice(0, 2).join(" ")}
                  </span>
                </td>
                <td className={`hidden py-2.5 sm:table-cell ${isToday ? "" : "text-text-2"}`}>{hijriDate(d.date.gregorian.date, hijriOffset, lang, digits)}</td>
                {SIX.map((k) => (
                  <td key={k} className="px-0.5 py-2.5 align-top sm:px-0">
                    <bdi>{formatClock(d.timings[k], clock, digits, lang)}</bdi>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
