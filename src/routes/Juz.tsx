import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import NotFound from "./NotFound";
import { buttonClass } from "@/components/ui/Button";
import { Fwd } from "@/components/ui/Fwd";
import { BackLink, ListRow, PageHeader, PrevNext, SectionHeader } from "@/components/ui/Page";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { useChapters, useJuzs } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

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
    <section className="page">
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
      {(juzs.isError || chapters.isError) && (
        <LoadErrorOrOffline
          onRetry={() => {
            void juzs.refetch();
            void chapters.refetch();
          }}
        />
      )}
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

      <PrevNext
        label={t("index.juzs")}
        prev={num > 1 ? { to: `/juz/${num - 1}`, caption: t("juz.prev"), title: t("index.juzName", { n: n(num - 1) }) } : null}
        next={num < 30 ? { to: `/juz/${num + 1}`, caption: t("juz.next"), title: t("index.juzName", { n: n(num + 1) }) } : null}
      />
    </section>
  );
}
