import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import NotFound from "./NotFound";
import { buttonClass } from "@/components/ui/Button";
import { BackLink, ListRow, PageHeader, PrevNext, SectionHeader } from "@/components/ui/Page";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { juzRead, useJuzParts, useReadingAyah } from "@/features/quran/reading";
import { useChapters } from "@/lib/api/quran";
import { useSettings } from "@/features/settings/store";
import { useLibrary } from "@/features/library/store";
import { Badge, ProgressBar } from "@/components/ui/Display";
import { useNumber } from "@/lib/format";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

/** /juz/:n — the surah ranges in one juz, a "start reading" action, and the neighbouring juz. */
export default function Juz() {
  const { n: param } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const juzs = useJuzParts();
  const chapters = useChapters();
  const progress = useLibrary((x) => x.progress);
  const lastRead = useLibrary((x) => x.readingMark ?? x.lastRead);
  const inBook = useSettings((x) => x.readerMode === "book");
  const num = Number(param);
  const segments = juzs.data?.[num - 1] ?? [];
  const opening = useReadingAyah(segments.length ? `${segments[0].surah}:${segments[0].start}` : null);
  if (!/^\d+$/.test(param ?? "") || num < 1 || num > 30) return <NotFound />;

  const first = segments[0];
  const last = segments[segments.length - 1];
  const title = t("index.juzName", { n: n(num) });
  const name = (id: number) => {
    const ch = chapters.data?.[id - 1];
    return ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(id);
  };
  const pct = juzRead(segments, progress);
  const inside = lastRead && segments.some((seg) => seg.surah === lastRead.surah && lastRead.ayah >= seg.start && lastRead.ayah <= seg.end);

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${title} · ${t("site.name")}`}</title>
      {first && last && <meta name="description" content={t("juz.metaDescription", { juz: title, from: `${name(first.surah)} ${n(first.from)}`, to: `${name(last.surah)} ${n(last.to)}` })} />}
      <BackLink to="/quran?tab=juzs" label={t("index.juzs")} />
      <PageHeader
        title={title}
        subtitle={
          first && last ? (
            <bdi>
              {name(first.surah)} {n(first.from)} – {name(last.surah)} {n(last.to)}
            </bdi>
          ) : (
            " "
          )
        }
        actions={
          <>
            {first && (
              <Link to={`/surah/${first.surah}/${first.start}`} className={buttonClass("primary", "md")}>
                {t("juz.start")}
              </Link>
            )}
            {/* Who reads in the mushaf already gets there with "start". */}
            {first && !inBook && (
              <Link to={`/mushaf?at=${first.surah}:${first.start}`} className={buttonClass("secondary", "md")}>
                {t("mushaf.openHere")}
              </Link>
            )}
            {inside && lastRead && (
              <Link to={`/surah/${lastRead.surah}/${lastRead.ayah}`} className={buttonClass("secondary", "md")}>
                {t("home.continueShort")}
              </Link>
            )}
          </>
        }
      />
      {opening.data && (
        <p className="quran-text mt-2 w-fit text-[26px] leading-[2] text-text" style={{ fontFamily: opening.data.family }} lang="ar" dir="rtl">
          {opening.data.text.replace(/^۞\s*/, "").split(" ").slice(0, 3).join(" ")} …
        </p>
      )}
      {pct > 0 && (
        <div className="mt-5 max-w-[420px]">
          <ProgressBar value={pct} label={t("index.juzProgress")} />
          <p className="mt-1.5 text-[13px] tabular-nums text-text-3">{t("juz.percentRead", { n: n(Math.round(pct)) })}</p>
        </div>
      )}

      <SectionHeader className="mt-10 md:mt-20" title={t("juz.surahsIn")} />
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
        {segments.map((seg) => (
          <ListRow
            key={seg.surah}
            to={`/surah/${seg.surah}/${seg.start}`}
            num={n(seg.surah)}
            title={name(seg.surah)}
            subtitle={t("juz.ayahRange", { from: n(seg.from), to: n(seg.to) })}
            meta={<Badge tone="neutral">{seg.whole ? t("juz.complete") : t("juz.part")}</Badge>}
          />
        ))}
      </ul>

      <PrevNext
        label={t("index.juzs")}
        prev={num > 1 ? { to: `/juz/${num - 1}`, caption: t("juz.prev"), title: t("index.juzName", { n: n(num - 1) }) } : null}
        next={num < 30 ? { to: `/juz/${num + 1}`, caption: t("juz.next"), title: t("index.juzName", { n: n(num + 1) }) } : null}
      />
    </section>
  );
}
