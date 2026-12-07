import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Fwd } from "@/components/ui/Fwd";
import { HadithCard } from "@/features/hadith/HadithCard";
import { useHadithBooks } from "@/features/hadith/api";
import { useHadithOfTheDay } from "@/features/hadith/daily";
import { bookAuthor, bookName } from "@/features/hadith/meta";
import { useHadithSettings } from "@/features/hadith/store";
import { useNumber } from "@/lib/format";
import { PageHeader, SectionHeader } from "@/components/ui/Page";
import { IconBadge } from "@/components/ui/IconBadge";
import { BookOpenText } from "lucide-react";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

export default function HadithHome() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const books = useHadithBooks();
  const daily = useHadithOfTheDay();
  const last = useHadithSettings((s) => s.last);
  const lastBook = last ? books.data?.find((b) => b.key === last.book) : null;

  return (
    <section className="page">
      <title>{`${t("nav.hadithFull")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("hadith.metaDescription")} />
      <PageHeader title={<>{t("nav.hadithFull")}</>} subtitle={t("hadith.intro")} />

      {lastBook && last && (
        <p className="mt-6 text-[15px]">
          <span className="text-muted">{t("hadith.continue")}: </span>
          <Link
            className="link"
            to={last.number != null ? `/hadith/${last.book}/${last.number}` : last.section != null ? `/hadith/${last.book}/section/${last.section}` : `/hadith/${last.book}`}
          >
            {bookName(lastBook, lang)}
            {last.number != null ? ` · ${t("hadith.numberN", { n: n(last.number) })}` : ""}
          </Link>
        </p>
      )}

      <section className="mt-12" aria-labelledby="daily-h">
        <SectionHeader id="daily-h" title={t("hadith.ofTheDay")} />
        {daily.h && daily.book ? (
          <HadithCard h={daily.h} book={daily.book} link />
        ) : daily.isError ? (
          <LoadErrorOrOffline onRetry={daily.retry} />
        ) : (
          <div className="space-y-3 border-b border-rule py-6" aria-hidden="true">
            <div className="skeleton h-5 w-full" />
            <div className="skeleton h-5 w-11/12" />
            <div className="skeleton h-5 w-2/3" />
          </div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="books-h">
        <SectionHeader id="books-h" title={t("hadith.collections")} />
        {books.isError && <LoadErrorOrOffline onRetry={() => books.refetch()} />}
        {/* Equal-height cards per row: title up to 2 lines, author on its own line (never cut), Latin name last. */}
        <ul className="mt-4 grid items-stretch gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))]">
          {(books.data ?? []).map((b) => (
            <li key={b.key} className="h-full">
              <Link to={`/hadith/${b.key}`} className="press group flex h-full flex-col card p-5 hover:bg-ink/[.03]">
                <IconBadge icon={BookOpenText} size="sm" className="mb-3" />
                <span className="line-clamp-2 font-display text-[21px] font-bold leading-snug group-hover:text-accent">{bookName(b, lang)}</span>
                {bookAuthor(b, lang) && <span className="mt-1 text-[14px] text-muted">{bookAuthor(b, lang)}</span>}
                <span className="truncate text-[13px] text-faint" dir={lang === "ar" ? "ltr" : undefined}>
                  {lang === "ar" ? b.en : b.ar}
                </span>
                <span className="mt-auto flex flex-wrap items-center gap-x-3 pt-3 text-[13px] text-muted tabular-nums">
                  {t("hadith.countN", { count: b.hadithCount, n: n(b.hadithCount) })}
                  {!b.hasSections && <span className="text-accent">{t("hadith.offlineReady")}</span>}
                </span>
              </Link>
            </li>
          ))}
          {books.isPending &&
            Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="card p-5" aria-hidden="true">
                <div className="skeleton h-6 w-40" />
                <div className="skeleton mt-2 h-3 w-24" />
              </li>
            ))}
        </ul>
      </section>

      <p className="mt-10 text-[13px] text-faint">
        {t("hadith.attribution")}{" "}
        <Link to="/about" className="link">
          {t("hadith.sources")}
          <Fwd />
        </Link>
      </p>
    </section>
  );
}
