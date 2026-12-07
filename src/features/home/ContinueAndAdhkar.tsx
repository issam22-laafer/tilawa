import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, Moon, Sun } from "lucide-react";
import { useLibrary } from "@/features/library/store";
import { useLocation } from "@/features/prayer/locationStore";
import { useChapters } from "@/lib/api/quran";
import { dateInZone, minutesInZone, toMinutes, useTimings } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";
import { useNow } from "@/lib/useDebounced";
import { khatmaPercent, useKhatma } from "@/features/library/khatma";

// Glazed tiles in their section hue (green for reading, plum for adhkar).
const CARD = "hero-surface press flex min-h-[148px] min-w-0 flex-col rounded-[24px] p-4";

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

  // Two compact cards side by side, so both sit on the first screen of a phone.
  return (
    <section className="mt-3 grid grid-cols-2 gap-3">
      <Link to={lastRead ? `/surah/${lastRead.surah}/${lastRead.ayah}` : "/surah/1"} className={CARD} data-section="quran">
        <span className="flex items-center gap-1.5 text-[13px] text-muted">
          <BookOpen size={15} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
          <span className="truncate">{lastRead ? t("home.continue") : t("home.start")}</span>
        </span>
        <span className="mt-1.5 line-clamp-2 font-display text-[21px] font-bold leading-snug">{chName ?? "\u00a0"}</span>
        <span className="mt-0.5 line-clamp-2 text-[13px] text-muted">{meta}</span>
        <span className="mt-auto block h-1 overflow-hidden rounded-full bg-line/40 pt-0" aria-hidden="true">
          <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </span>
      </Link>
      <Link to={`/adhkar/${morning ? "morning" : "evening"}`} className={CARD} data-section="adhkar">
        <span className="flex items-center gap-1.5 text-[13px] text-muted">
          <Icon size={15} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
          <span className="truncate">{t("home.adhkarLabel")}</span>
        </span>
        <span className="mt-1.5 line-clamp-2 font-display text-[21px] font-bold leading-snug">{morning ? t("home.morning") : t("home.evening")}</span>
        <span className="mt-0.5 line-clamp-2 text-[13px] text-muted">{morning ? t("home.morningHint") : t("home.eveningHint")}</span>
      </Link>
    </section>
  );
}
