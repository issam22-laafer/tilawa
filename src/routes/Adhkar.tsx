import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Fwd } from "@/components/ui/Fwd";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { CORE, bundledCategory, useHisnChapters } from "@/features/adhkar/data";
import { useTodayCounts } from "@/features/adhkar/store";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";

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
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-display text-[26px] font-bold">{t("nav.adhkar")}</h1>
        <Link to="/tasbih" className="link text-[15px]">
          {t("tasbih.title")}
          <Fwd />
        </Link>
      </div>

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
      <input
        type="search"
        className="field mt-6 max-w-[520px] text-[16px]"
        placeholder={t("adhkar.searchChapters")}
        aria-label={t("adhkar.searchChapters")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="mt-4">
        {hisn.isPending && <RowsSkeleton count={9} />}
        {hisn.isError && (
          <p className="py-6 text-error">
            {t("common.loadError")}{" "}
            <button type="button" className="link" onClick={() => hisn.refetch()}>
              {t("common.retry")}
            </button>
          </p>
        )}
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
