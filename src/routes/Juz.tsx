import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import NotFound from "./NotFound";
import { buttonClass } from "@/components/ui/Button";
import { BackLink, ListRow, PageHeader, PrevNext, SectionHeader } from "@/components/ui/Page";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { useChapters, useJuzs, useVerse } from "@/lib/api/quran";
import { useLibrary } from "@/features/library/store";
import { Badge, ProgressBar } from "@/components/ui/Display";
import { useNumber } from "@/lib/format";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

/** /juz/:n — the surah ranges in one juz, a "start reading" action, and the neighbouring juz. */
export default function Juz() {
  const { n: param } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const juzs = useJuzs();
  const chapters = useChapters();
  const progress = useLibrary((x) => x.progress);
  const lastRead = useLibrary((x) => x.readingMark ?? x.lastRead);
  const num = Number(param);
  const juzData = juzs.data?.find((j) => j.juz_number === num);
  const firstKey = juzData ? `${Object.keys(juzData.verse_mapping)[0]}:${Object.values(juzData.verse_mapping)[0].split("-")[0]}` : null;
  const opening = useVerse(firstKey);
  if (!/^\d+$/.test(param ?? "") || num < 1 || num > 30) return <NotFound />;

  const juz = juzs.data?.find((j) => j.juz_number === num);
  const segments = juz
    ? Object.entries(juz.verse_mapping).map(([s, range]) => {
        const [from, to] = range.split("-").map(Number);
        return { surah: Number(s), from, to: to ?? from };
      })
    : [];
  const first = segments[0];
  const last = segments[segments.length - 1];
  const title = t("index.juzName", { n: n(num) });
  const name = (id: number) => {
    const ch = chapters.data?.[id - 1];
    return ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(id);
  };
  // Read so far: the furthest ayah per surah, counted inside this juz.
  const read = segments.reduce((acc, seg) => acc + Math.max(0, Math.min(progress[seg.surah] ?? 0, seg.to) - seg.from + 1), 0);
  const pct = juz ? (read / juz.verses_count) * 100 : 0;
  const inside = lastRead && segments.some((seg) => seg.surah === lastRead.surah && lastRead.ayah >= seg.from && lastRead.ayah <= seg.to);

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
              <Link to={`/surah/${first.surah}/${first.from}`} className={buttonClass("primary", "md")}>
                {t("juz.start")}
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
        <p className="quran-text mt-2 w-fit text-[26px] leading-[2] text-text" lang="ar" dir="rtl">
          {opening.data.text_uthmani.split(" ").slice(0, 3).join(" ")} …
        </p>
      )}
      {pct > 0 && (
        <div className="mt-5 max-w-[420px]">
          <ProgressBar value={pct} label={t("index.juzProgress")} />
          <p className="mt-1.5 text-[13px] tabular-nums text-text-3">{t("juz.percentRead", { n: n(Math.round(pct)) })}</p>
        </div>
      )}

      <SectionHeader className="mt-14 md:mt-20" title={t("juz.surahsIn")} />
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
          const complete = !!ch && seg.from === 1 && seg.to === ch.verses_count;
          return (
            <ListRow
              key={seg.surah}
              to={`/surah/${seg.surah}/${seg.from}`}
              num={n(seg.surah)}
              title={name(seg.surah)}
              subtitle={t("juz.ayahRange", { from: n(seg.from), to: n(seg.to) })}
              meta={<Badge tone="neutral">{complete ? t("juz.complete") : t("juz.part")}</Badge>}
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
