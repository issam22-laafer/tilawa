import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FilterBar } from "@/components/ui/Filters";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { ROWS_GRID } from "@/features/quran/IndexRows";
import { useFortyBook, useHadithBook, useHadithSections } from "@/features/hadith/api";
import { bookAuthor, bookName, sectionTitle } from "@/features/hadith/meta";
import { hadithLead } from "@/features/hadith/parse";
import { useHadithSettings } from "@/features/hadith/store";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import NotFound from "./NotFound";
import { PageHeader } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Display";

export default function HadithBook() {
  const { book: key } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const { book, isPending, isError, refetch } = useHadithBook(key);
  const sections = useHadithSections(key, !!book?.hasSections);
  const forty = useFortyBook(book && !book.hasSections ? key : undefined, null);
  const setLast = useHadithSettings((s) => s.set);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (book) setLast({ last: { book: book.key, at: Date.now() } });
  }, [book, setLast]);

  const rows = useMemo(() => {
    const f = normalizeArabic(filter.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))));
    return (sections.data ?? [])
      .map((s) => ({ ...s, title: sectionTitle(key!, s, lang, n, t) }))
      .filter((s) => !f || normalizeArabic(`${s.title} ${s.en} ${s.n}`).includes(f));
  }, [sections.data, filter, key, lang, n, t]);

  if (isError) return <LoadErrorOrOffline onRetry={() => refetch()} />;
  if (!isPending && !book) return <NotFound />;

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      {book && <title>{`${bookName(book, lang)} · ${t("site.name")}`}</title>}
      {book && <meta name="description" content={t(book.hasSections ? "hadith.bookMetaDescription" : "hadith.fortyMetaDescription", { name: bookName(book, lang), author: bookAuthor(book, lang), n: n(book.hadithCount) })} />}
      <PageHeader
        crumbs={[{ to: "/hadith", label: t("nav.hadith") }, { label: book ? bookName(book, lang) : "" }]}
        title={book ? bookName(book, lang) : <span className="skeleton inline-block h-9 w-56" />}
        subtitle={
          book && (
            <span className="flex flex-col gap-2">
              {lang !== "ar" && (
                <span className="self-start font-naskh text-[18px] text-text" lang="ar" dir="rtl">
                  {book.ar}
                </span>
              )}
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {bookAuthor(book, lang) && <span>{bookAuthor(book, lang)}</span>}
                <span className="tabular-nums text-text-3">{t("hadith.countN", { count: book.hadithCount, n: n(book.hadithCount) })}</span>
                {book.hasSections && <span className="tabular-nums text-text-3">{t("hadith.sectionsN", { count: book.sectionCount, n: n(book.sectionCount) })}</span>}
                {book.collectionStatus === "sahih" && <Badge tone="neutral">{t("hadith.sahihCollection")}</Badge>}
                {!book.hasSections && <Badge>{t("hadith.offlineBadge")}</Badge>}
              </span>
            </span>
          )
        }
      />

      {book?.hasSections && (
        <>
          <FilterBar
            search={{ value: filter, onChange: setFilter, label: t("hadith.filterSections") }}
            summary={filter && sections.data ? { text: t("hadith.sectionsN", { count: rows.length, n: n(rows.length) }), onReset: () => setFilter("") } : null}
          />
          {sections.isError && <LoadErrorOrOffline onRetry={() => sections.refetch()} />}
          <ul className={`mt-4 ${ROWS_GRID}`}>
            {rows.map((s) => (
              <li key={s.n}>
                <Link to={`/hadith/${key}/section/${s.n}`} className="group list-row list-row-link">
                  <span className="list-num">{n(s.n)}</span>
                  <span className="min-w-0 flex-1 list-title group-hover:text-accent">
                    {s.n === 0 && s.strays && !s.en ? t("hadith.unclassified") : s.title}
                  </span>
                  <span className="shrink-0 text-end text-[13px] text-text-3 tabular-nums" dir="ltr">
                    {n(s.first)}–{n(s.last)}
                  </span>
                </Link>
              </li>
            ))}
            {sections.isPending &&
              Array.from({ length: 8 }, (_, i) => (
                <li key={i} className="list-row" aria-hidden="true">
                  <div className="skeleton h-6 w-48" />
                </li>
              ))}
          </ul>
          {sections.data && rows.length === 0 && <p className="py-6 text-muted">{t("hadith.noSectionMatch")}</p>}
        </>
      )}

      {book && !book.hasSections && (
        <ol className={`mt-6 ${ROWS_GRID}`}>
          {forty.isError && <LoadErrorOrOffline onRetry={() => forty.refetch()} />}
          {(forty.data ?? []).map((h) => (
            <li key={h.number}>
              <Link to={`/hadith/${key}/${h.number}`} className="group list-row list-row-link">
                <span className="list-num">{n(h.number)}</span>
                <span className="line-clamp-2 min-w-0 flex-1 font-naskh text-[18px] leading-[1.9] text-text" lang="ar" dir="rtl">
                  {hadithLead(h.text)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
