import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, Check, Moon } from "lucide-react";
import { usePrayerDay, useRemaining } from "@/features/prayer/usePrayerDay";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { dayMinutes } from "@/lib/api/prayer";
import { useSettings } from "@/features/settings/store";
import { formatClock, useNumber } from "@/lib/format";
import { haptic } from "@/lib/haptics";

/** Ramadan progress per Hijri year: the nights of Taraweeh prayed and the juz read (1–30). */
interface RamadanState {
  years: Record<number, { taraweeh: number[]; juz: number[] }>;
  toggle: (year: number, kind: "taraweeh" | "juz", day: number) => void;
}
export const useRamadan = create<RamadanState>()(
  persist(
    (set) => ({
      years: {},
      toggle: (year, kind, day) =>
        set((s) => {
          const y = s.years[year] ?? { taraweeh: [], juz: [] };
          const list = y[kind].includes(day) ? y[kind].filter((d) => d !== day) : [...y[kind], day];
          return { years: { ...s.years, [year]: { ...y, [kind]: list } } };
        }),
    }),
    { name: "rahiquna-ramadan", version: 1 },
  ),
);

const umAlQura = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
/** The Umm al-Qura date of a calendar day (UTC ms), `shift` days later. */
function hijriOf(day: number, shift: number) {
  const parts = umAlQura.formatToParts(day + shift * 86_400_000);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value.replace(/\D/g, ""));
  return { year: get("year"), month: get("month"), day: get("day") };
}

/**
 * The day of Ramadan at the chosen city, with the user's ±days adjustment, and its `night`: from Maghrib on it is that of the next
 * day, so the card opens on the evening before the first fast, and on the last evening there is no night left to pray.
 * (Out of season: localStorage "rahiquna-ramadan-preview" = "1".)
 */
export function useRamadanDay(): { year: number; day: number; night: number | null } | null {
  const offset = usePrayerSettings((s) => s.hijriOffset);
  const { date, q, nowMin } = usePrayerDay(30_000);
  const now = new Date();
  const [d, m, y] = date ? date.split("-").map(Number) : [now.getDate(), now.getMonth() + 1, now.getFullYear()];
  const today = Date.UTC(y, m - 1, d);
  const evening = !!q.data && nowMin >= dayMinutes(q.data.timings, "Maghrib");
  const h = hijriOf(today, offset);
  const night = hijriOf(today, offset + (evening ? 1 : 0));
  if (h.month === 9) return { year: h.year, day: h.day, night: night.month === 9 ? night.day : null };
  if (night.month === 9) return { year: night.year, day: night.day, night: night.day };
  if (typeof localStorage !== "undefined" && localStorage.getItem("rahiquna-ramadan-preview") === "1") return { year: h.year, day: Math.min(h.day, 30), night: Math.min(h.day, 30) };
  return null;
}

/**
 * The Ramadan card: the countdown to iftar (or to the end of suhoor), today's juz of the month-long khatma and
 * tonight's Taraweeh as two ticks, and the month so far as thirty dots.
 */
export function RamadanCard({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { n, digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const h = useRamadanDay();
  const { q, nowMin } = usePrayerDay(30_000);
  const remaining = useRemaining();
  const year = useRamadan((s) => (h ? s.years[h.year] : undefined));
  const toggle = useRamadan((s) => s.toggle);
  if (!h) return null;
  const day = h.day;
  const juzDone = year?.juz.includes(day) ?? false;
  const night = h.night;
  const tarDone = night != null && (year?.taraweeh.includes(night) ?? false);
  const timings = q.data?.timings;

  let line: string | null = null;
  if (timings) {
    const fajr = dayMinutes(timings, "Fajr");
    const maghrib = dayMinutes(timings, "Maghrib");
    if (nowMin < fajr) line = `${t("ramadan.suhoorEnds")} ${remaining(fajr - nowMin)}`;
    else if (nowMin < maghrib) line = `${t("ramadan.iftar")} ${remaining(maghrib - nowMin)}`;
    else if (night != null) line = t("prayer.suhoorAt", { time: formatClock(q.data!.around.find((x) => x.day === 1)!.time, clock, digits, lang) });
  }
  const tick = (kind: "taraweeh" | "juz", which: number) => {
    haptic("light");
    toggle(h.year, kind, which);
  };

  return (
    <section aria-labelledby="ramadan-h" data-section="honey" className={`rounded-[var(--r-lg)] border border-border bg-surface p-4 md:p-6 ${className}`}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-tint text-accent" aria-hidden="true">
          <Moon size={20} strokeWidth={1.7} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="ramadan-h" className="font-display text-[22px] font-bold leading-tight text-text">
            {t("ramadan.title", { n: n(day) })}
          </h2>
          {line && <p className="mt-1 text-[15px] font-medium text-accent">{line}</p>}
        </div>
      </div>

      <ul className="mt-4 overflow-hidden rounded-[var(--r-md)] border border-border">
        <li className="flex min-h-14 items-center gap-3 border-b border-border ps-3 pe-1">
          <BookOpen size={18} strokeWidth={1.6} className="shrink-0 text-text-2" aria-hidden="true" />
          <Link to={`/juz/${Math.min(day, 30)}`} className="min-w-0 flex-1 text-text hover:text-accent">
            {t("ramadan.juzToday", { n: n(Math.min(day, 30)) })}
          </Link>
          <TickButton on={juzDone} label={t("ramadan.juzDone")} onClick={() => tick("juz", day)} />
        </li>
        {night != null && (
          <li className="flex min-h-14 items-center gap-3 ps-3 pe-1">
            <Moon size={18} strokeWidth={1.6} className="shrink-0 text-text-2" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-text">{t("ramadan.taraweeh")}</span>
            <TickButton on={tarDone} label={t("ramadan.taraweehDone")} onClick={() => tick("taraweeh", night)} />
          </li>
        )}
      </ul>

      {/* The month: one dot a night, filled for Taraweeh, ringed for the juz. */}
      <div className="mt-4" aria-label={t("ramadan.month", { all: n(30), t: n(year?.taraweeh.length ?? 0), j: n(year?.juz.length ?? 0) })} role="img">
        <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5">
          {Array.from({ length: 30 }, (_, i) => {
            const d = i + 1;
            const tar = year?.taraweeh.includes(d);
            const juz = year?.juz.includes(d);
            return (
              <span
                key={d}
                className={`aspect-square rounded-full ${tar ? "bg-accent" : "bg-surface-2"} ${juz ? "ring-2 ring-accent ring-offset-1 ring-offset-surface" : ""} ${d === day ? "outline outline-1 outline-offset-2 outline-text-3" : ""}`}
              />
            );
          })}
        </div>
        <p className="mt-2 text-[13px] text-text-2" aria-hidden="true">
          {t("ramadan.month", { t: n(year?.taraweeh.length ?? 0), j: n(year?.juz.length ?? 0) })}
        </p>
      </div>
    </section>
  );
}

function TickButton({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface-2">
      <span className={`grid size-7 place-items-center rounded-full ${on ? "bg-accent text-on-accent" : "border-2 border-border-strong"}`} aria-hidden="true">
        {on && <Check size={15} strokeWidth={3} />}
      </span>
    </button>
  );
}
