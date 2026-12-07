import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { HadithCard } from "@/features/hadith/HadithCard";
import { useHadithBooks } from "@/features/hadith/api";
import { useHadithOfTheDay } from "@/features/hadith/daily";
import { bookAuthor, bookName } from "@/features/hadith/meta";
import { useHadithSettings } from "@/features/hadith/store";
import { useNumber } from "@/lib/format";
import { PageHeader, SectionHeader } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Display";
import { TILE_GRID, TileCard, TileSkeleton } from "@/components/ui/Card";
import { BookOpenText } from "lucide-react";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

export default function HadithHome() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const books = useHadithBooks();
  const daily = useHadithOfTheDay();
  const last = useHadithSettings((s) => s.last);
  const lastBook = last ? books.data?.find((b) => b.key === last.book) : null;

  const all = books.data ?? [];
  const groups = [
    { id: "forty", title: t("hadith.groupForty"), items: all.filter((b) => !b.hasSections) },
    { id: "six", title: t("hadith.groupSix"), items: all.filter((b) => b.hasSections) },
  ];

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("nav.hadithFull")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("hadith.metaDescription")} />
      <PageHeader title={t("nav.hadithFull")} subtitle={all.length ? t("hadith.subtitleN", { n: n(all.length) }) : t("hadith.intro")} />

      {lastBook && last && (
        <Link
          className="press mt-4 flex min-h-12 max-w-[560px] items-center gap-3 rounded-[var(--r-md)] bg-accent-tint px-4 text-[15px] text-accent"
          to={last.number != null ? `/hadith/${last.book}/${last.number}` : last.section != null ? `/hadith/${last.book}/section/${last.section}` : `/hadith/${last.book}`}
        >
          <span className="min-w-0 flex-1 truncate">
            <span className="font-semibold">{t("hadith.continue")}</span>
            <span aria-hidden="true"> · </span>
            {bookName(lastBook, lang)}
            {last.number != null ? ` · ${t("hadith.numberN", { n: n(last.number) })}` : ""}
          </span>
        </Link>
      )}

      <section className="mt-10" aria-labelledby="daily-h">
        <SectionHeader id="daily-h" title={t("hadith.ofTheDay")} />
        {daily.h && daily.book ? (
          <HadithCard h={daily.h} book={daily.book} link />
        ) : daily.isError ? (
          <LoadErrorOrOffline onRetry={daily.retry} />
        ) : (
          <div className="card space-y-3 p-4 md:p-5" aria-hidden="true">
            <div className="skeleton h-5 w-full" />
            <div className="skeleton h-5 w-11/12" />
            <div className="skeleton h-5 w-2/3" />
          </div>
        )}
      </section>

      {books.isError && <LoadErrorOrOffline onRetry={() => books.refetch()} />}
      {groups.map((g) => (
        <section key={g.id} className="mt-10" aria-labelledby={`g-${g.id}`}>
          <SectionHeader id={`g-${g.id}`} title={g.title} />
          <ul className={`mt-2 ${TILE_GRID}`}>
            {g.items.map((b) => (
              <TileCard
                key={b.key}
                to={`/hadith/${b.key}`}
                icon={BookOpenText}
                badge={!b.hasSections && <Badge>{t("hadith.offlineBadge")}</Badge>}
                title={bookName(b, lang)}
                subtitle={bookAuthor(b, lang) || (lang !== "ar" ? b.ar : undefined)}
                meta={t("hadith.countN", { count: b.hadithCount, n: n(b.hadithCount) })}
              />
            ))}
            {books.isPending && Array.from({ length: 4 }, (_, i) => <TileSkeleton key={i} />)}
          </ul>
        </section>
      ))}

      <p className="mt-10 text-[13px] text-text-3">
        {t("hadith.attribution")}{" "}
        <Link to="/about#sources" className="link">
          {t("hadith.sources")}
        </Link>
      </p>
    </section>
  );
}
