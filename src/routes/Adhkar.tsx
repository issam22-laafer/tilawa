import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FilterBar } from "@/components/ui/Filters";
import { TILE_GRID, TileCard } from "@/components/ui/Card";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { CORE, bundledCategory, useHisnChapters } from "@/features/adhkar/data";
import { localDay, useTasbih, useTodayCounts } from "@/features/adhkar/store";
import { useDayPhase } from "@/features/home/Today";
import { Badge, ProgressBar } from "@/components/ui/Display";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { BedDouble, CircleDot, HandHeart, Moon, Sun, Sunrise, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { morning: Sun, evening: Moon, "after-prayer": HandHeart, sleep: BedDouble, waking: Sunrise };
import { PageHeader, SectionHeader } from "@/components/ui/Page";

export default function Adhkar() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const counts = useTodayCounts();
  const hisn = useHisnChapters(lang);
  const [q, setQ] = useState("");

  const progressFor = (slug: "morning" | "evening") => {
    const cat = bundledCategory(slug, lang, "");
    const done = cat.items.filter((d) => (counts[`${slug}:${d.id}`] ?? 0) >= d.count).length;
    return { done, total: cat.items.length, label: t("adhkar.progress", { done: n(done), total: n(cat.items.length) }) };
  };

  const chapters = useMemo(() => {
    const nq = normalizeArabic(q);
    return (hisn.data ?? []).filter((c) => !nq || normalizeArabic(c.TITLE).includes(nq));
  }, [hisn.data, q]);

  const tasbihToday = useTasbih((s) => s.history[localDay()] ?? 0);
  const { now, fajr, asr, isha } = useDayPhase();
  // The category for the time of day (same rules as Home).
  const nowSlug = now >= fajr && now < asr ? "morning" : now >= asr && now < isha ? "evening" : "sleep";

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("nav.adhkar")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("adhkar.metaDescription")} />
      <PageHeader title={t("nav.adhkar")} subtitle={t("adhkar.subtitle")} />

      {/* The daily categories and the tasbih: one grid of tile cards. */}
      <ul className={`mt-6 ${TILE_GRID}`}>
        {CORE.map((c) => {
          const progress = c.slug === "morning" || c.slug === "evening" ? progressFor(c.slug) : null;
          const finished = !!progress && progress.done >= progress.total;
          return (
            <TileCard
              key={c.slug}
              to={`/adhkar/${c.slug}`}
              icon={ICONS[c.slug] ?? HandHeart}
              badge={c.slug === nowSlug && !finished ? <Badge>{t("prayer.now")}</Badge> : finished ? <Badge>{t("adhkar.doneToday")}</Badge> : null}
              title={t(c.key)}
              subtitle={progress ? progress.label : t("adhkar.hisn")}
              footer={progress && !finished ? <ProgressBar value={(progress.done / Math.max(1, progress.total)) * 100} label={t(c.key)} /> : null}
            />
          );
        })}
        <TileCard to="/tasbih" icon={CircleDot} title={t("tasbih.title")} subtitle={t("adhkar.tasbihToday", { n: n(tasbihToday) })} />
      </ul>

      <SectionHeader className="mt-10" title={t("adhkar.hisn")} />
      <p className="text-[14px] text-text-2">{t("adhkar.hisnHint")}</p>
      <FilterBar
        className="!mt-4"
        search={{ value: q, onChange: setQ, label: t("adhkar.searchChapters") }}
        summary={q && hisn.data ? { text: t("adhkar.chapterCount", { count: chapters.length, n: n(chapters.length) }), onReset: () => setQ("") } : null}
      />
      <div className="mt-4">
        {hisn.isPending && <RowsSkeleton count={9} />}
        {hisn.isError && <LoadErrorOrOffline onRetry={() => hisn.refetch()} offlineKey="offline.hisnNotSaved" />}
        <ul className={ROWS_GRID}>
          {chapters.map((c) => (
            <li key={c.ID}>
              <Link to={`/adhkar/hisn-${c.ID}`} className="list-row list-row-link">
                <span className="list-num">{n(c.ID)}</span>
                <span className="list-title min-w-0 flex-1">{c.TITLE}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
