import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { BellRing, Check, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ICON, IconButton } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import { requestNotifications } from "@/features/prayer/AdhanSettings";
import { fullDaysStreak, logKey, usePrayerLog } from "@/features/prayer/logStore";
import { FIVE, type Prayer5 } from "@/features/prayer/prayerStore";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { useSettings } from "@/features/settings/store";
import { dayMinutes } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { useHabitFormat } from "./format";
import { Tile } from "./HabitStats";
import { MAX_HABITS, NAFILA_MAX, PRESETS, RAWATIB, dayKey, praysDhuhr, rakahsOn, rawatibOn, rawatibStreak, shiftDay, stepNafila, weekday, type Habit, type Ratiba } from "./logic";
import { fardOf, setFard, useHabits, useToday } from "./store";
import { WEEK_DAYS, Week } from "./Week";

/** The Prophet's words, exactly as the site's hadith books give them: Tirmidhi 415 (sahih, al-Albani), Muslim 881. */
const HADITH = {
  rawatib: { text: "مَنْ صَلَّى فِي يَوْمٍ وَلَيْلَةٍ ثِنْتَىْ عَشْرَةَ رَكْعَةً بُنِيَ لَهُ بَيْتٌ فِي الْجَنَّةِ أَرْبَعًا قَبْلَ الظُّهْرِ وَرَكْعَتَيْنِ بَعْدَهَا وَرَكْعَتَيْنِ بَعْدَ الْمَغْرِبِ وَرَكْعَتَيْنِ بَعْدَ الْعِشَاءِ وَرَكْعَتَيْنِ قَبْلَ صَلاَةِ الْفَجْرِ", to: "/hadith/tirmidhi/415" },
  jumua: { text: "إِذَا صَلَّى أَحَدُكُمُ الْجُمُعَةَ فَلْيُصَلِّ بَعْدَهَا أَرْبَعًا", to: "/hadith/muslim/2036" },
};
/** Each prayer with the sunnah prayers around it. */
const AROUND: Record<Prayer5, { before?: Ratiba; after?: Ratiba }> = {
  Fajr: { before: "fajr" },
  Dhuhr: { before: "dhuhrBefore", after: "dhuhrAfter" },
  Asr: {},
  Maghrib: { after: "maghrib" },
  Isha: { after: "isha" },
};
const COLUMNS = "grid grid-cols-[minmax(0,1fr)_64px_64px_64px] items-center @max-[300px]:grid-cols-[minmax(0,1fr)_54px_52px_54px] @min-[560px]:grid-cols-4";

/** The prayers of a day on one screen: each of the five beside its sunnah prayers, then duha, the night and witr (the prayer log, and a tab of the habits). */
export function DayPrayers() {
  const { t } = useTranslation();
  const { n, lang, digits, progress, sep } = useNumber();
  const fmt = useHabitFormat();
  const clock = useSettings((s) => s.clock);
  const { q, nowMin, date } = usePrayerDay(30_000);
  const { habits, nawafil, fridayDhuhr, save, setNafila, setFriday } = useHabits();
  const days = usePrayerLog((s) => s.days);
  const phoneDay = useToday();
  // The day of the chosen city, as its times: the phone may be in another time zone.
  const today = date ? logKey(date) : phoneDay;
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked && picked > shiftDay(today, -WEEK_DAYS) ? picked : today;
  const timings = day === today ? q.data?.timings : undefined;

  const fard = fardOf(days, day);
  const sunnah = rawatibOn(nawafil, day, fridayDhuhr);
  const jumua = sunnah.keys.includes("jumua");
  const full = fard.length === 5 && sunnah.done === sunnah.due;
  const rakahs = (count: number) => t("nawafil.rakahs", { count, n: n(count) });
  const recent = Array.from({ length: 400 }, (_, i) => shiftDay(today, -i));

  const remind = async () => {
    if (habits.length >= MAX_HABITS) return toast(t("habits.full", { n: n(MAX_HABITS) }));
    const p = PRESETS.find((x) => x.key === "rawatib")!;
    save({ id: crypto.randomUUID(), preset: p.key, days: p.days, time: p.time, created: dayKey(new Date()) } satisfies Habit);
    toast(t("nawafil.added", { time: fmt.time(p.time!) }));
    await requestNotifications();
    if (typeof Notification !== "undefined" && Notification.permission === "denied") toast(t("adhan.notificationsBlocked"), { duration: 8000 });
  };
  const sunnahCell = (k?: Ratiba) => {
    if (!k) return <span />;
    const on = !!nawafil[day]?.[k];
    return (
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${t(`nawafil.${k}`)}${sep}${rakahs(RAWATIB[k])}`}
        onClick={() => {
          haptic(on ? "light" : "success");
          setNafila(day, k, on ? 0 : RAWATIB[k]);
        }}
        className="press group grid h-[60px] w-full place-items-center rounded-full"
      >
        <span className={`grid size-9 place-items-center rounded-full border transition-colors text-[15px] font-medium tabular-nums ${on ? "border-transparent bg-accent-tint text-accent" : "border-border-input text-text-2 group-hover:border-accent"}`}>{on ? <Check size={18} strokeWidth={2.4} aria-hidden="true" /> : n(RAWATIB[k])}</span>
      </button>
    );
  };

  return (
    <div className="@container">
      <Week
        of={(d) => {
          const s = rawatibOn(nawafil, d, fridayDhuhr);
          return { done: fardOf(days, d).length + s.keys.filter((k) => nawafil[d]?.[k]).length, due: 5 + s.keys.length };
        }}
        day={day}
        today={today}
        onPick={setPicked}
      />
      <div className="@min-[880px]:grid @min-[880px]:grid-cols-[minmax(0,1fr)_320px] @min-[880px]:items-start @min-[880px]:gap-8">
        <section aria-labelledby="prayers-day" className="mt-4">
          <h2 id="prayers-day" className="font-display text-[22px] leading-snug font-bold text-text">
            {day === today ? t("habits.todayTitle") : fmt.date(day, { weekday: "long", day: "numeric", month: "long" })}
          </h2>
          <p className={`flex items-center gap-1.5 text-[14px] leading-[1.6] text-text-2 ${full ? "!text-accent font-medium" : ""}`} aria-live="polite">
            {full && <Check size={18} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />}
            <span>
              {day === today && !fard.length && !sunnah.done
                ? t("nawafil.start")
                : `${t("nawafil.fardCount", { p: progress(fard.length, 5) })}${sep}${t("nawafil.sunnahCount", { p: progress(sunnah.done, sunnah.due) })}`}
            </span>
          </p>

          <div className="mt-3 overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
            <div className={`${COLUMNS} border-b border-border py-2 ps-4 pe-1 text-center text-[12px] leading-tight text-text-2`} aria-hidden="true">
              <span />
              <span>{t("nawafil.before")}</span>
              <span>{t("nawafil.fard")}</span>
              <span>{t("nawafil.after")}</span>
            </div>
            <ul>
              {FIVE.map((k) => {
                const on = fard.includes(k);
                const friday = k === "Dhuhr" && jumua;
                const name = t(friday ? "prayer.jumuah" : `prayer.${k.toLowerCase()}`);
                const around = friday ? { after: "jumua" as const } : AROUND[k];
                const ahead = !!timings && dayMinutes(timings, k) > nowMin;
                return (
                  <li key={k} className={`${COLUMNS} border-b border-border ps-4 pe-1 last:border-b-0`}>
                    <span className="min-w-0">
                      <span className={`block break-words text-[16px] leading-snug font-medium ${ahead ? "text-text-2" : "text-text"}`}>{name}</span>
                      {timings && (
                        <span className="block text-[13px] leading-[1.6] text-text-2">
                          <bdi>{formatClock(timings[k], clock, digits, lang)}</bdi>
                        </span>
                      )}
                    </span>
                    {sunnahCell("before" in around ? around.before : undefined)}
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={name}
                      onClick={() => {
                        haptic(on ? "light" : "success");
                        setFard(day, on ? fard.filter((x) => x !== k) : [...fard, k]);
                      }}
                      className="press group grid h-[60px] w-full place-items-center rounded-full"
                    >
                      <span className={`grid size-10 place-items-center rounded-full border-2 transition-colors ${on ? "border-accent bg-accent text-on-accent" : "border-border-input text-transparent group-hover:border-accent"}`} aria-hidden="true">
                        <Check size={20} strokeWidth={3} />
                      </span>
                    </button>
                    {sunnahCell(around.after)}
                  </li>
                );
              })}
            </ul>
          </div>
          {weekday(day) === 5 && (
            <button type="button" onClick={() => setFriday(day, jumua)} className="press mt-1 inline-flex min-h-11 items-center text-[14px] font-medium text-accent hover:underline">
              {t(praysDhuhr(nawafil, day, fridayDhuhr) ? "nawafil.toJumua" : "nawafil.toDhuhr")}
            </button>
          )}
          <p className="mt-2 text-[13px] leading-[1.6] text-text-2">{t("nawafil.hint")}</p>
        </section>

        <div>
          <section aria-labelledby="nawafil-others" className="mt-6 @min-[880px]:mt-4">
            <h2 id="nawafil-others" className="font-display text-[22px] leading-snug font-bold text-text">
              {t("nawafil.others")}
            </h2>
            <ul className="mt-3 overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
              {(["duha", "night", "witr"] as const).map((k) => {
                const v = nawafil[day]?.[k] ?? 0;
                const name = t(`nawafil.${k}`);
                const step = (by: 1 | -1) => {
                  haptic("light");
                  setNafila(day, k, stepNafila(k, v, by));
                };
                return (
                  <li key={k} className="flex min-h-[60px] items-center gap-1 border-b border-border py-1.5 ps-4 pe-2 last:border-b-0">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] leading-snug font-medium text-text">{name}</span>
                      <span className="block text-[13px] leading-[1.6] text-text-2">{v ? rakahs(v) : t(`nawafil.${k}Hint`)}</span>
                    </span>
                    {v > 0 && (
                      <>
                        <IconButton label={t("nawafil.less", { name })} onClick={() => step(-1)}>
                          <Minus {...ICON} />
                        </IconButton>
                        <output aria-label={rakahs(v)} aria-live="polite" className="w-8 text-center text-[18px] font-semibold tabular-nums text-text">
                          {n(v)}
                        </output>
                      </>
                    )}
                    <IconButton label={t("nawafil.more", { name })} disabled={v >= NAFILA_MAX[k]} onClick={() => step(1)}>
                      <Plus {...ICON} />
                    </IconButton>
                  </li>
                );
              })}
            </ul>
          </section>

          <dl className="mt-4 grid grid-cols-3 gap-2">
            <Tile label={t("nawafil.fardStreak")}>{n(fullDaysStreak(Object.fromEntries(recent.map((d) => [d, fardOf(days, d)])), recent))}</Tile>
            <Tile label={t("nawafil.streak")}>{n(rawatibStreak(nawafil, today, fridayDhuhr))}</Tile>
            <Tile label={t("nawafil.week", { n: n(7) })}>{n(recent.slice(0, 7).reduce((sum, d) => sum + rakahsOn(nawafil, d), 0))}</Tile>
          </dl>
          {!habits.some((h) => h.preset === "rawatib") && (
            <Button variant="tonal" size="lg" full icon={<BellRing />} className="mt-3" onClick={() => void remind()}>
              {t("nawafil.remind")}
            </Button>
          )}
        </div>
      </div>

      <div className={`mt-3 grid items-start gap-3 ${jumua ? "@min-[640px]:grid-cols-2" : ""}`}>
        {(jumua ? (["rawatib", "jumua"] as const) : (["rawatib"] as const)).map((k) => (
          <figure key={k} className="rounded-[var(--r-lg)] border border-border bg-surface px-4 py-4">
            <blockquote lang="ar" dir="rtl" className="font-display text-[18px] leading-[1.9] text-text">
              «{HADITH[k].text}»
            </blockquote>
            {lang !== "ar" && <p className="mt-2 text-[14px] leading-[1.6] text-text-2">{t(`nawafil.${k}Meaning`)}</p>}
            <figcaption className="mt-2 text-[13px] leading-[1.6] text-text-2">
              {t(`nawafil.${k}Source`)}{" "}
              <Link to={HADITH[k].to} className="link whitespace-nowrap">
                {t("nawafil.read")}
              </Link>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
