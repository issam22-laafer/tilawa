import { useTranslation } from "react-i18next";
import { Check, Flame, Minus, Plus } from "lucide-react";
import { BackLink, PageHeader, SectionHeader } from "@/components/ui/Page";
import { IconButton } from "@/components/ui/IconButton";
import { Note } from "@/components/ui/Display";
import { useLocation } from "@/features/prayer/locationStore";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { FIVE, type Prayer5 } from "@/features/prayer/prayerStore";
import { fullDaysStreak, usePrayerLog } from "@/features/prayer/logStore";
import { dateInZone, toMinutes } from "@/lib/api/prayer";
import { useSettings } from "@/features/settings/store";
import { formatClock, useNumber } from "@/lib/format";
import { completePreset } from "@/features/habits/store";
import { haptic } from "@/lib/haptics";

const DAYS = 14;

/** /prayer-times/log — tick the prayers prayed today, see the last two weeks, and count the prayers to make up. */
export default function PrayerLog() {
  const { t } = useTranslation();
  const { n, lang, digits } = useNumber();
  const clock = useSettings((s) => s.clock);
  const place = useLocation((s) => s.current);
  const { q, nowMin } = usePrayerDay(30_000);
  const { days, qada, toggle, addQada } = usePrayerLog();
  const tz = place?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const keys = Array.from({ length: DAYS }, (_, i) => dateInZone(tz, new Date(Date.now() - i * 86_400_000)));
  const today = keys[0];
  const done = days[today] ?? [];
  const timings = q.data?.timings;
  const streak = fullDaysStreak(days, keys);
  const totalQada = FIVE.reduce((a, k) => a + (qada[k] ?? 0), 0);
  const name = (k: Prayer5) => t(`prayer.${k.toLowerCase()}`);
  const dayName = (key: string, i: number) => {
    if (i === 0) return t("prayer.today");
    const [d, m, y] = key.split("-").map(Number);
    try {
      return new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", timeZone: "UTC", numberingSystem: digits }).format(Date.UTC(y, m - 1, d));
    } catch {
      return key;
    }
  };
  const tick = (date: string, k: Prayer5) => {
    haptic("light");
    toggle(date, k);
    // The fifth prayer of today ticks the habit "the five prayers".
    if (date === today && usePrayerLog.getState().days[today]?.length === 5) completePreset("salat");
  };

  return (
    <section className="page mx-auto max-w-[var(--w-reading)]">
      <title>{`${t("log.title")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("log.metaDescription")} />
      <BackLink to="/prayer-times" label={t("nav.prayer")} />
      <PageHeader title={t("log.title")} subtitle={t("log.subtitle")} />

      {/* Today: five large toggles. */}
      <section aria-labelledby="log-today" className="mt-6 overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-5">
          <h2 id="log-today" className="font-semibold text-text">
            {done.length ? t("log.today", { n: n(done.length), total: n(5) }) : t("log.todayNone")}
          </h2>
          {streak > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-tint px-3 py-1 text-[13px] font-medium text-accent">
              <Flame size={15} strokeWidth={1.8} aria-hidden="true" />
              {t("log.streak", { count: streak, n: n(streak) })}
            </span>
          )}
        </div>
        <div className="@container grid grid-cols-5 border-t border-border">
          {FIVE.map((k) => {
            const on = done.includes(k);
            const due = timings ? toMinutes(timings[k]) <= nowMin : true;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={on}
                onClick={() => tick(today, k)}
                className={`flex min-h-24 min-w-0 flex-col items-center justify-center gap-1.5 border-s border-border px-0.5 py-3 transition-colors first:border-s-0 ${on ? "bg-accent-tint" : "hover:bg-surface-2"}`}
              >
                <span className={`grid size-8 place-items-center rounded-full border-2 ${on ? "border-accent bg-accent text-on-accent" : due ? "border-border-strong text-transparent" : "border-border text-transparent"}`} aria-hidden="true">
                  <Check size={16} strokeWidth={3} />
                </span>
                <span className={`max-w-full truncate text-[14px] @max-[300px]:text-[12px] @max-[260px]:text-[10.5px] ${on ? "font-semibold text-text" : due ? "text-text" : "text-text-3"}`}>{name(k)}</span>
                <span className="text-[11px] tabular-nums text-text-3">
                  <bdi>{timings ? formatClock(timings[k], clock, digits, lang) : ""}</bdi>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* The last two weeks: a grid to fill in what wasn't ticked on the day. */}
      <SectionHeader className="mt-10" title={t("log.history")} />
      <div className="overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
        <table className="w-full table-fixed text-center max-sm:[&_th:first-child]:ps-3">
          <thead>
            <tr className="border-b border-border text-[12px] text-text-2">
              <th scope="col" className="w-[30%] py-2 ps-4 text-start font-medium">
                <span className="sr-only">{t("prayer.day")}</span>
              </th>
              {FIVE.map((k) => (
                <th key={k} scope="col" className="py-2 font-medium">
                  {t(`prayer.short_${k.toLowerCase()}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keys.map((key, i) => {
              const row = days[key] ?? [];
              return (
                <tr key={key} className="border-b border-border last:border-b-0">
                  <th scope="row" className={`py-1 ps-4 text-start text-[13px] leading-tight font-normal ${i === 0 ? "font-semibold text-accent" : "text-text-2"}`}>
                    {dayName(key, i)}
                  </th>
                  {FIVE.map((k) => {
                    const on = row.includes(k);
                    return (
                      <td key={k} className="py-1">
                        <button
                          type="button"
                          aria-pressed={on}
                          aria-label={`${name(k)} · ${dayName(key, i)}`}
                          onClick={() => tick(key, k)}
                          className="mx-auto grid h-10 w-full max-w-10 place-items-center rounded-full hover:bg-surface-2"
                        >
                          <span className={`grid size-6 place-items-center rounded-full ${on ? "bg-accent text-on-accent" : "border border-border"}`} aria-hidden="true">
                            {on && <Check size={13} strokeWidth={3} />}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Qada: a counter per prayer, up when one is missed, down when one is made up. */}
      <SectionHeader className="mt-10" title={t("log.qada")} />
      <p className="-mt-1 mb-4 text-[14px] leading-[1.7] text-text-2">{t("log.qadaHint")}</p>
      <ul className="overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
        {FIVE.map((k) => (
          <li key={k} className="flex min-h-16 items-center gap-2 border-b border-border ps-4 pe-2 last:border-b-0 md:ps-5">
            <span className="min-w-0 flex-1 text-text">{name(k)}</span>
            <IconButton label={t("log.madeUp", { name: name(k) })} onClick={() => addQada(k, -1)} disabled={!qada[k]}>
              <Minus size={18} strokeWidth={1.8} />
            </IconButton>
            <output className="w-12 text-center font-display text-[24px] font-bold tabular-nums text-text" aria-live="polite">
              {n(qada[k] ?? 0)}
            </output>
            <IconButton label={t("log.addMissed", { name: name(k) })} onClick={() => addQada(k, 1)}>
              <Plus size={18} strokeWidth={1.8} />
            </IconButton>
          </li>
        ))}
        <li className="flex min-h-14 items-center justify-between bg-surface-2 px-4 text-[14px] md:px-5">
          <span className="text-text-2">{t("log.qadaTotal")}</span>
          <span className="font-semibold tabular-nums text-text">{n(totalQada)}</span>
        </li>
      </ul>
      <Note className="mt-4">{t("log.private")}</Note>
    </section>
  );
}
