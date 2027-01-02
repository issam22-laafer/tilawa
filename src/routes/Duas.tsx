import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { buttonClass } from "@/components/ui/Button";
import { TILE_GRID, TileCard } from "@/components/ui/Card";
import { FilterBar } from "@/components/ui/Filters";
import { Fwd } from "@/components/ui/Fwd";
import { EmptyState, PageHeader, SectionHeader } from "@/components/ui/Page";
import { useToday } from "@/features/habits/store";
import { translationOn, useHadithSettings } from "@/features/hadith/store";
import { DUAS, DUAS_COUNT, duaOfDay, duaPath, meaningOf, searchDuas, wordsOf } from "@/features/duas/data";
import { LOOK } from "@/features/duas/look";
import { useNumber } from "@/lib/format";

/** The du'as transmitted from the Prophet ﷺ: the one of the day, a search over all of them, then the subjects. */
export default function Duas() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const translated = translationOn(useHadithSettings((s) => s.showTranslation), lang);
  // In the address, so that Back from a du'a finds the same results.
  const [params, setParams] = useSearchParams();
  const [q, type] = useState(params.get("q") ?? "");
  const setQ = (v: string) => (type(v), setParams(v ? { q: v } : {}, { replace: true, state: { keepScroll: true } }));
  const found = useMemo(() => searchDuas(q, lang), [q, lang]);
  const searching = q.trim() !== "";
  const total = searching ? found.length : DUAS_COUNT;

  // Asked here so that the page follows midnight.
  const today = useToday();
  const daily = duaOfDay(new Date(`${today}T12:00:00`));

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]" data-section="duas">
      <title>{`${t("duas.title")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("duas.metaDescription")} />
      <PageHeader title={t("duas.title")} subtitle={t("duas.subtitle")} />

      <FilterBar
        className="!mt-4 md:!mt-6"
        search={{ value: q, onChange: setQ, label: t("duas.search") }}
        summary={{ text: t("duas.count", { count: total, n: n(total) }), onReset: searching ? () => setQ("") : undefined }}
      />

      {searching ? (
        found.length ? (
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {found.map(({ subject, item }) => {
              const { icon: Icon, hue } = LOOK[subject.slug];
              return (
                <li key={`${subject.slug}/${item.id}`} data-section={hue}>
                  <Link to={duaPath(subject.slug, item.id)} className="press flex h-full items-start gap-3 rounded-[var(--r-lg)] border border-border bg-surface p-4 hover:border-accent">
                    <Icon size={22} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] font-semibold leading-snug text-text">{item.title[lang]}</span>
                      <span className="mt-1 line-clamp-2 block font-naskh text-[18px] leading-[1.8] text-text-2" lang="ar" dir="rtl">
                        {wordsOf(item).join(" … ")}
                      </span>
                      <span className="mt-1 block text-[13px] text-text-3">{subject.title[lang]}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title={t("duas.none")} text={t("duas.noneHint")} action={{ onClick: () => setQ(""), label: t("duas.showAll") }} />
        )
      ) : (
        <>
          <section data-section={LOOK[daily.subject.slug].hue} aria-labelledby="dua-day" className="mt-5 rounded-[var(--r-lg)] bg-accent-tint p-5 md:mt-6 md:p-7">
            <h2 id="dua-day" className="text-[14px] text-text-2">
              {t("duas.ofTheDay")} · {daily.item.title[lang]}
            </h2>
            <p className="measure mt-2 font-naskh text-[24px] font-medium leading-[2] text-text md:text-[28px]" lang="ar" dir="rtl">
              {wordsOf(daily.item).join(" … ")}
            </p>
            {translated && (
              <p className="mt-2 max-w-[70ch] text-[16px] leading-[1.65] text-text-2" dir="ltr" lang={lang === "fr" ? "fr" : "en"}>
                {meaningOf(daily.item, lang)}
              </p>
            )}
            <Link to={duaPath(daily.subject.slug, daily.item.id)} className={buttonClass("secondary", "md", "mt-4")}>
              {t("duas.open")}
              <Fwd />
            </Link>
          </section>

          <SectionHeader className="mt-8 md:mt-14" id="duas-subjects" title={t("duas.subjects")} />
          <ul className={`mt-3 ${TILE_GRID} max-md:[&_.ledger-cell]:min-h-32`}>
            {DUAS.map((c) => (
              <TileCard key={c.slug} to={`/duas/${c.slug}`} icon={LOOK[c.slug].icon} section={LOOK[c.slug].hue} title={c.title[lang]} meta={t("duas.count", { count: c.items.length, n: n(c.items.length) })} />
            ))}
          </ul>
          <p className="mt-8 max-w-[70ch] text-[14px] leading-[1.7] text-text-2">{t("duas.note")}</p>
        </>
      )}
    </section>
  );
}
