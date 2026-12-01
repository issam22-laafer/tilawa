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
import { buttonClass } from "@/components/ui/Button";
import { CircleDot } from "lucide-react";
import { PageHeader } from "@/components/ui/Page";

export default function Adhkar() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const counts = useTodayCounts();
  const hisn = useHisnChapters(lang);
  const [q, setQ] = useState("");

  const progressFor = (slug: "morning" | "evening") => {
    const cat = bundledCategory(slug, lang, "");
    const done = cat.items.filter((d) => (counts[`${slug}:${d.id}`] ?? 0) >= d.count).length;
    return t("adhkar.progress", { done: n(done), total: n(cat.items.length) });
  };

  const chapters = useMemo(() => {
    const nq = normalizeArabic(q);
    return (hisn.data ?? []).filter((c) => !nq || normalizeArabic(c.TITLE).includes(nq));
  }, [hisn.data, q]);

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.adhkar")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("adhkar.metaDescription")} />
      <PageHeader
        title={t("nav.adhkar")}
        actions={
          <Link to="/tasbih" className={buttonClass("secondary", "sm")}>
              <CircleDot size={16} strokeWidth={1.75} aria-hidden="true" />
              {t("tasbih.title")}
            </Link>
        }
      />

      <ul className={`mt-8 ${ROWS_GRID}`}>
        {CORE.map((c) => (
          <li key={c.slug}>
            <Link to={`/adhkar/${c.slug}`} className="group flex items-baseline justify-between gap-4 border-b border-rule py-4">
              <span className="font-display text-[23px] font-bold group-hover:text-accent">{t(c.key)}</span>
              <span className="text-[13px] text-muted">
                {c.slug === "morning" || c.slug === "evening" ? progressFor(c.slug) : t("adhkar.hisn")}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-[88px] font-display text-[24px] font-bold">{t("adhkar.hisn")}</h2>
      <p className="mt-1 text-[14px] text-muted">{t("adhkar.hisnHint")}</p>
      <SearchField className="mt-6 max-w-[520px]" label={t("adhkar.searchChapters")} value={q} onValueChange={setQ} />
      <div className="mt-4">
        {hisn.isPending && <RowsSkeleton count={9} />}
        {hisn.isError && <LoadErrorOrOffline onRetry={() => hisn.refetch()} offlineKey="offline.hisnNotSaved" />}
        <ul className={ROWS_GRID}>
          {chapters.map((c) => (
            <li key={c.ID}>
              <Link to={`/adhkar/hisn-${c.ID}`} className="group flex items-baseline gap-4 border-b border-rule py-3">
                <span className="w-7 shrink-0 text-[13px] text-muted tabular-nums">{n(c.ID)}</span>
                <span className="group-hover:text-accent">{c.TITLE}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
