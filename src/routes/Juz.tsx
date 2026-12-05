import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import NotFound from "./NotFound";
import { buttonClass } from "@/components/ui/Button";
import { BackArrow, Fwd } from "@/components/ui/Fwd";
import { BackLink, ListRow, PageHeader, SectionHeader } from "@/components/ui/Page";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { useChapters, useJuzs } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";

/** /juz/:n — the surah ranges in one juz, a "start reading" action, and the neighbouring juz. */
export default function Juz() {
  const { n: param } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const juzs = useJuzs();
  const chapters = useChapters();
  const num = Number(param);
  if (!/^\d+$/.test(param ?? "") || num < 1 || num > 30) return <NotFound />;

  const juz = juzs.data?.find((j) => j.juz_number === num);
  const segments = juz
    ? Object.entries(juz.verse_mapping).map(([s, range]) => {
        const [from, to] = range.split("-").map(Number);
        return { surah: Number(s), from, to: to ?? from };
      })
    : [];
  const first = segments[0];
  const title = t("index.juzName", { n: n(num) });

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${title} | ${t("site.name")}`}</title>
      <BackLink to="/quran?tab=juzs" label={t("index.juzs")} />
      <PageHeader
        title={title}
        subtitle={juz ? t("index.ayahs", { count: juz.verses_count, n: n(juz.verses_count) }) : " "}
        actions={
          first && (
            <Link to={`/surah/${first.surah}/${first.from}`} className={buttonClass("primary", "md")}>
              {t("juz.start")}
              <Fwd />
            </Link>
          )
        }
      />

      <SectionHeader className="mt-10" title={t("juz.surahsIn")} />
      {(juzs.isPending || chapters.isPending) && <RowsSkeleton count={3} />}
      {(juzs.isError || chapters.isError) && <p className="py-6 text-error">{t("common.loadError")}</p>}
      <ul className={`mt-2 ${ROWS_GRID}`}>
        {segments.map((seg) => {
          const ch = chapters.data?.[seg.surah - 1];
          return (
            <ListRow
              key={seg.surah}
              to={`/surah/${seg.surah}/${seg.from}`}
              num={n(seg.surah)}
              title={ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(seg.surah)}
              subtitle={t("juz.ayahRange", { from: n(seg.from), to: n(seg.to) })}
            />
          );
        })}
      </ul>

      <nav className="mt-12 grid gap-3 border-t border-rule pt-8 sm:grid-cols-2" aria-label={t("index.juzs")}>
        {num > 1 ? (
          <Link to={`/juz/${num - 1}`} rel="prev" className="press group flex min-h-16 flex-col justify-center rounded-[8px] border border-line px-4 py-3 hover:bg-ink/[.04]">
            <span className="text-[13px] text-muted">
              <BackArrow /> {t("juz.prev")}
            </span>
            <span className="font-display text-[22px] font-bold group-hover:text-accent">{t("index.juzName", { n: n(num - 1) })}</span>
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
        {num < 30 && (
          <Link to={`/juz/${num + 1}`} rel="next" className="press group flex min-h-16 flex-col items-end justify-center rounded-[8px] border border-line px-4 py-3 text-end hover:bg-ink/[.04]">
            <span className="text-[13px] text-muted">
              {t("juz.next")} <Fwd />
            </span>
            <span className="font-display text-[22px] font-bold group-hover:text-accent">{t("index.juzName", { n: n(num + 1) })}</span>
          </Link>
        )}
      </nav>
    </section>
  );
}
