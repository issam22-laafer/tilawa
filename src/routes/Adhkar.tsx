import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { CORE, bundledCategory, useHisnChapters } from "@/features/adhkar/data";
import { useTodayCounts } from "@/features/adhkar/store";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { IconBadge } from "@/components/ui/IconBadge";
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

  return (
    <section className="page">
      <title>{`${t("nav.adhkar")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("adhkar.metaDescription")} />
      <PageHeader title={t("nav.adhkar")} />

      {/* The daily categories and the tasbih as one grid of cards; morning/evening show today's progress. */}
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {CORE.map((c) => {
          const progress = c.slug === "morning" || c.slug === "evening" ? progressFor(c.slug) : null;
          return (
            <li key={c.slug}>
              <Link to={`/adhkar/${c.slug}`} className="card press group flex h-full flex-col gap-3 p-4 hover:bg-ink/[.03]">
                <IconBadge icon={ICONS[c.slug] ?? HandHeart} />
                <span className="font-display text-[19px] font-bold leading-snug group-hover:text-accent">{t(c.key)}</span>
                <span className="mt-auto text-[13px] text-muted">{progress ? progress.label : t("adhkar.hisn")}</span>
                {progress && (
                  <span className="block h-1 overflow-hidden rounded-full bg-accent-tint" aria-hidden="true">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
        <li>
          <Link to="/tasbih" className="card press group flex h-full flex-col gap-3 p-4 hover:bg-ink/[.03]">
            <IconBadge icon={CircleDot} />
            <span className="font-display text-[19px] font-bold leading-snug group-hover:text-accent">{t("tasbih.title")}</span>
            <span className="mt-auto text-[13px] text-muted">{t("adhkar.tasbihHint")}</span>
          </Link>
        </li>
      </ul>

      <SectionHeader className="mt-12" title={t("adhkar.hisn")} />
      <p className="mt-1 text-[14px] text-muted">{t("adhkar.hisnHint")}</p>
      <SearchField className="mt-6 max-w-[520px]" label={t("adhkar.searchChapters")} value={q} onValueChange={setQ} />
      <div className="mt-4">
        {hisn.isPending && <RowsSkeleton count={9} />}
        {hisn.isError && <LoadErrorOrOffline onRetry={() => hisn.refetch()} offlineKey="offline.hisnNotSaved" />}
        <ul className={ROWS_GRID}>
          {chapters.map((c) => (
            <li key={c.ID}>
              <Link to={`/adhkar/hisn-${c.ID}`} className="group list-row list-row-link">
                <span className="list-num">{n(c.ID)}</span>
                <span className="list-title group-hover:text-accent">{c.TITLE}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
