import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, Moon, Sun, Target } from "lucide-react";
import { useLibrary } from "@/features/library/store";
import { useLocation } from "@/features/prayer/locationStore";
import { useChapters } from "@/lib/api/quran";
import { dateInZone, minutesInZone, toMinutes, useTimings } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";
import { useNow } from "@/lib/useDebounced";
import { khatmaPercent, useKhatma } from "@/features/library/khatma";

// Glazed tiles in their section hue (green for reading, plum for adhkar, terracotta for the khatma):
// the icon in its well on top, the words at the bottom.
const CARD = "hero-surface press flex min-h-[176px] min-w-0 flex-col rounded-[28px] p-4 sm:p-5";
const WELL = "hero-well h-11 w-11";
const LABEL = "mt-auto block truncate pt-4 text-[13px]";
const TITLE = "mt-0.5 line-clamp-2 font-display text-[22px] font-bold leading-snug sm:text-[26px]";

export function ContinueAndAdhkar() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const lastRead = useLibrary((s) => s.lastRead);
  const progress = useLibrary((s) => s.progress);
  const plan = useKhatma((s) => s.plan);
  const { data: chapters } = useChapters();
  const place = useLocation((s) => s.current);
  const now = useNow(60_000);
  // Shares the cached query with PrayerRow — no extra request.
  const timings = useTimings(place, place ? dateInZone(place.timezone, now) : null).data?.timings;

  // Morning until Dhuhr, evening afterwards. Without a location, fall back to local noon.
  const nowMin = place ? minutesInZone(place.timezone, now) : now.getHours() * 60 + now.getMinutes();
  const dhuhr = timings ? toMinutes(timings.Dhuhr) : 12 * 60;
  const morning = nowMin < dhuhr;

  const ch = lastRead ? chapters?.[lastRead.surah - 1] : chapters?.[0];

  const chName = ch && (lang === "ar" ? ch.name_arabic : ch.name_simple);

  const meta = lastRead
    ? [t("quran.ayahN", { n: n(lastRead.ayah) }), lastRead.juz ? t("home.juz", { n: n(lastRead.juz) }) : null, plan ? t("home.khatma", { p: n(khatmaPercent(plan)) }) : null]
        .filter(Boolean)
        .join(" · ")
    : t("home.startHint");
  const pct = lastRead && ch ? Math.min(100, Math.round(((progress[lastRead.surah] ?? lastRead.ayah) / ch.verses_count) * 100)) : 0;
  const Icon = morning ? Sun : Moon;

  const khatmaPct = plan ? khatmaPercent(plan) : 0;

  // Placed in Home's tile grid: continue (wide on desktop), adhkar, and the khatma (desktop only).
  return (
    <>
      <Link to={lastRead ? `/surah/${lastRead.surah}/${lastRead.ayah}` : "/surah/1"} className={`${CARD} md:col-span-2`} data-section="quran">
        <span className={WELL}>
          <BookOpen size={22} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className={LABEL}>{lastRead ? t("home.continue") : t("home.start")}</span>
        <span className={TITLE}>{chName ?? " "}</span>
        <span className="mt-0.5 line-clamp-2 text-[13px]">{meta}</span>
        <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
          <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </span>
      </Link>
      <Link to={`/adhkar/${morning ? "morning" : "evening"}`} className={CARD} data-section="adhkar">
        <span className={WELL}>
          <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className={LABEL}>{t("home.adhkarLabel")}</span>
        <span className={TITLE}>{morning ? t("home.morning") : t("home.evening")}</span>
        <span className="mt-0.5 line-clamp-2 text-[13px]">{morning ? t("home.morningHint") : t("home.eveningHint")}</span>
      </Link>
      <Link to="/library?tab=khatma" className={`${CARD} max-md:hidden`} data-section="library">
        <span className={WELL}>
          <Target size={22} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className={LABEL}>{t("library.khatma")}</span>
        <span className={TITLE}>{plan ? `${n(khatmaPct)}٪` : t("khatma.start")}</span>
        {plan && (
          <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${khatmaPct}%` }} />
          </span>
        )}
      </Link>
    </>
  );
}
