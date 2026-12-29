import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FilterBar } from "@/components/ui/Filters";
import { TILE_GRID, TileCard } from "@/components/ui/Card";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { CORE, bundledCategory, useHisnChapters } from "@/features/adhkar/data";
import { localDay, useTasbih, useTodayCounts } from "@/features/adhkar/store";
import { useDayPhase } from "@/features/home/Today";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { BedDouble, HandHeart, Moon, Sun, Sunrise, type LucideIcon } from "lucide-react";
import { Tasbih } from "@/components/ui/icons";

const ICONS: Record<string, LucideIcon> = { morning: Sun, evening: Moon, "after-prayer": HandHeart, sleep: BedDouble, waking: Sunrise };
/** Each daily category keeps one colour (dawn honey, night lapis, prayer green, sleep plum, waking teal), so it is found by colour. */
const HUE: Record<string, string> = { morning: "honey", evening: "lapis", "after-prayer": "green", sleep: "plum", waking: "teal" };
import { PageHeader, SectionHeader } from "@/components/ui/Page";

export default function Adhkar() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const counts = useTodayCounts();
  const hisn = useHisnChapters(lang);
  // In the address, so that Back from a chapter finds the same list.
  const [params, setParams] = useSearchParams();
  const [q, type] = useState(params.get("q") ?? "");
  const setQ = (v: string) => (type(v), setParams(v ? { q: v } : {}, { replace: true, state: { keepScroll: true } }));

  const progressFor = (slug: "morning" | "evening") => {
    const cat = bundledCategory(slug, lang, "");
    const done = cat.items.filter((d) => (counts[`${slug}:${d.id}`] ?? 0) >= d.count).length;
    return { done, total: cat.items.length, label: done ? t("adhkar.progress", { done: n(done), total: n(cat.items.length) }) : t("adhkar.dhikrCount", { count: cat.items.length, n: n(cat.items.length) }) };
  };

  const chapters = useMemo(() => {
    const nq = normalizeArabic(q);
    // In the order of the book (the numbers shown): the source lists them in its own.
    return [...(hisn.data ?? [])].sort((a, b) => a.ID - b.ID).filter((c) => !nq || normalizeArabic(c.TITLE).includes(nq));
  }, [hisn.data, q]);

  const tasbihToday = useTasbih((s) => s.history[localDay()] ?? 0);
  const { now, fajr, asr, isha } = useDayPhase();
  // The category for the time of day (same rules as Home).
  const nowSlug = now >= fajr && now < asr ? "morning" : now >= asr && now < isha ? "evening" : "sleep";

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("nav.adhkar")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("adhkar.metaDescription")} />
      <PageHeader title={t("nav.adhkar")} subtitle={t("adhkar.subtitle")} />

      {/* The daily categories and the tasbih: one grid of tile cards. */}
      <ul className={`mt-4 md:mt-6 ${TILE_GRID} max-md:[&_.ledger-cell]:min-h-32`}>
        {CORE.map((c) => {
          const progress = c.slug === "morning" || c.slug === "evening" ? progressFor(c.slug) : null;
          const finished = !!progress && progress.done >= progress.total;
          return (
            <TileCard
              key={c.slug}
              to={`/adhkar/${c.slug}`}
              icon={ICONS[c.slug] ?? HandHeart}
              section={HUE[c.slug]}
              now={c.slug === nowSlug && !finished}
              badge={c.slug === nowSlug && !finished ? t("prayer.now") : finished ? t("adhkar.doneToday") : null}
              title={t(c.key)}
              meta={progress ? progress.label : t("adhkar.hisn")}
              progress={progress ? (progress.done / Math.max(1, progress.total)) * 100 : null}
            />
          );
        })}
        <TileCard to="/tasbih" icon={Tasbih} section="terra" title={t("tasbih.title")} meta={tasbihToday ? t("adhkar.tasbihToday", { n: n(tasbihToday) }) : t("adhkar.tasbihNone")} />
      </ul>

      <SectionHeader className="mt-10 md:mt-20" title={t("adhkar.hisn")} />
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
