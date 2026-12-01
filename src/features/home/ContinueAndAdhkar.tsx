import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Fwd } from "@/components/ui/Fwd";
import { useLibrary } from "@/features/library/store";
import { useLocation } from "@/features/prayer/locationStore";
import { useChapters } from "@/lib/api/quran";
import { dateInZone, minutesInZone, toMinutes, useTimings } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";
import { useNow } from "@/lib/useDebounced";
import { khatmaPercent, useKhatma } from "@/features/library/khatma";
import { buttonClass } from "@/components/ui/Button";

function Column({ label, title, meta, link }: { label: string; title: string; meta: string; link: React.ReactNode }) {
  return (
    <div className="py-10">
      <p className="text-[14px] text-muted">{label}</p>
      <p className="mt-2 font-display text-[30px] font-bold leading-snug">{title}</p>
      <p className="mt-1 text-[14px] text-muted">{meta}</p>
      <p className="mt-4 text-[15px]">{link}</p>
    </div>
  );
}

export function ContinueAndAdhkar() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const lastRead = useLibrary((s) => s.lastRead);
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

  const continueMeta = lastRead
    ? [
        lastRead.juz ? t("home.juz", { n: n(lastRead.juz) }) : null,
        plan ? t("home.khatma", { p: n(khatmaPercent(plan)) }) : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : t("home.startHint");

  return (
    <section className="mt-[72px] grid border-y border-rule md:grid-cols-2">
      <div className="md:pe-12">
        <Column
          label={t("home.continueLabel")}
          title={chName ? (lastRead ? `${chName} · ${n(lastRead.ayah)}` : chName) : " "}
          meta={continueMeta || " "}
          link={
            lastRead ? (
              <Link to={`/surah/${lastRead.surah}/${lastRead.ayah}`} className={buttonClass("primary", "sm")}>
                {t("home.continue")}
                <Fwd />
              </Link>
            ) : (
              <Link to="/surah/1" className={buttonClass("primary", "sm")}>
                {t("home.start")}
                <Fwd />
              </Link>
            )
          }
        />
      </div>
      <div className="border-t border-rule md:border-s md:border-t-0 md:ps-12">
        <Column
          label={t("home.adhkarLabel")}
          title={morning ? t("home.morning") : t("home.evening")}
          meta={morning ? t("home.morningHint") : t("home.eveningHint")}
          link={
            <Link to={`/adhkar/${morning ? "morning" : "evening"}`} className={buttonClass("secondary", "sm")}>
              {t("home.startAdhkar")}
              <Fwd />
            </Link>
          }
        />
      </div>
    </section>
  );
}
