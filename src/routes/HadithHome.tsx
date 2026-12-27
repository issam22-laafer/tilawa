import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { HadithCard } from "@/features/hadith/HadithCard";
import { useHadithBooks } from "@/features/hadith/api";
import { useHadithOfTheDay } from "@/features/hadith/daily";
import { bookAuthor, bookName } from "@/features/hadith/meta";
import { useHadithSettings } from "@/features/hadith/store";
import { useNumber } from "@/lib/format";
import { SearchField } from "@/components/ui/SearchField";
import { ListRow, PageHeader, SectionHeader } from "@/components/ui/Page";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

export default function HadithHome() {
  const { t } = useTranslation();
  const { n, lang, sep } = useNumber();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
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
      <title>{`${t("nav.hadithFull")} · ${t("hadith.titleTail")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("hadith.metaDescription")} />
      <PageHeader title={t("nav.hadithFull")} subtitle={all.length ? t("hadith.subtitleN", { n: n(all.length) }) : t("hadith.intro")} />

      <form
        className="mt-4 max-w-[560px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) navigate(`/search?in=hadith&q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <SearchField value={q} onValueChange={setQ} label={t("hadith.searchIn")} />
      </form>

      {lastBook && last && (
        <Link
          className="press mt-4 flex min-h-12 max-w-[560px] items-center gap-3 border-y border-border px-1 text-[15px] text-accent hover:bg-surface/70 before:h-0.5 before:w-4 before:shrink-0 before:rounded-full before:bg-accent before:content-['']"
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

      {/* The one regular place for musk (kit): the hadith of the day as one card on the musk tint. */}
      <section className="mt-10 md:mt-20" aria-labelledby="daily-h" data-section="musk">
        <SectionHeader id="daily-h" title={<span className="text-musk">{t("hadith.ofTheDay")}</span>} />
        {daily.h && daily.book ? (
          <HadithCard h={daily.h} book={daily.book} link hero />
        ) : daily.isError ? (
          <LoadErrorOrOffline onRetry={daily.retry} />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-[var(--r-lg)] bg-accent-tint px-5 py-8 md:px-12" aria-hidden="true">
            <div className="skeleton h-4 w-3/4 max-w-[520px]" />
            <div className="skeleton mt-2 h-6 w-full max-w-[680px]" />
            <div className="skeleton h-6 w-11/12 max-w-[640px]" />
            <div className="skeleton h-6 w-2/3 max-w-[480px]" />
          </div>
        )}
      </section>

      {books.isError && <LoadErrorOrOffline onRetry={() => books.refetch()} />}
      {groups.map((g) => (
        <section key={g.id} className="mt-10 md:mt-20" aria-labelledby={`g-${g.id}`}>
          <SectionHeader id={`g-${g.id}`} title={g.title} />
          {/* The same ruled rows as the Quran index: number, the book's name, then author · count · offline. */}
          {books.isPending ? (
            <RowsSkeleton count={g.id === "forty" ? 3 : 6} />
          ) : (
            <ul className={ROWS_GRID}>
              {g.items.map((b, i) => (
                <ListRow
                  key={b.key}
                  to={`/hadith/${b.key}`}
                  num={n(i + 1)}
                  title={<span lang={lang === "ar" ? "ar" : undefined}>{lang === "ar" ? b.ar : bookName(b, lang)}</span>}
                  subtitle={
                    <>
                      {[bookAuthor(b, lang), t("hadith.countN", { count: b.hadithCount, n: n(b.hadithCount) })].filter(Boolean).join(sep)}
                      {!b.hasSections && (
                        <>
                          {" · "}
                          <span data-section="green" className="whitespace-nowrap text-accent">
                            {t("hadith.offlineBadge")}
                          </span>
                        </>
                      )}
                    </>
                  }
                  meta={
                    lang !== "ar" ? (
                      <span className="font-surah text-[22px] leading-[1.35] text-text @max-[420px]:hidden" lang="ar" dir="rtl">
                        {b.ar}
                      </span>
                    ) : undefined
                  }
                />
              ))}
            </ul>
          )}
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
