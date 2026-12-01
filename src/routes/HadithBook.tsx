import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { BackArrow } from "@/components/ui/Fwd";
import { ROWS_GRID } from "@/features/quran/IndexRows";
import { useFortyBook, useHadithBook, useHadithSections } from "@/features/hadith/api";
import { bookAuthor, bookName, sectionTitle } from "@/features/hadith/meta";
import { useHadithSettings } from "@/features/hadith/store";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import NotFound from "./NotFound";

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
    <section className="pt-10 sm:pt-14">
      {book && <title>{`${bookName(book, lang)} · ${t("site.name")}`}</title>}
      <p className="crumb text-[14px]">
        <Link to="/hadith" className="link text-muted">
          <BackArrow />
          {t("nav.hadith")}
        </Link>
      </p>
      <h1 className="mt-4 font-display text-[30px] font-bold">{book ? bookName(book, lang) : <span className="skeleton inline-block h-9 w-56" />}</h1>
      {book && (
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-muted">
          {bookAuthor(book, lang) && <span>{bookAuthor(book, lang)}</span>}
          <span className="tabular-nums">{t("hadith.countN", { count: book.hadithCount, n: n(book.hadithCount) })}</span>
          {book.hasSections && <span className="tabular-nums">{t("hadith.sectionsN", { count: book.sectionCount, n: n(book.sectionCount) })}</span>}
          {book.collectionStatus === "sahih" && <span className="rounded-full border border-accent/40 px-2.5 py-0.5 text-[12px] text-accent">{t("hadith.sahihCollection")}</span>}
          {!book.hasSections && <span className="text-accent">{t("hadith.offlineReady")}</span>}
        </p>
      )}

      {book?.hasSections && (
        <>
          <SearchField className="mt-8 max-w-[420px]" label={t("hadith.filterSections")} value={filter} onValueChange={setFilter} />
          {sections.isError && <LoadErrorOrOffline onRetry={() => sections.refetch()} />}
          <ul className={`mt-4 ${ROWS_GRID}`}>
            {rows.map((s) => (
              <li key={s.n}>
                <Link to={`/hadith/${key}/section/${s.n}`} className="group flex items-baseline gap-4 border-b border-rule py-4">
                  <span className="w-7 shrink-0 text-[14px] text-muted tabular-nums">{n(s.n)}</span>
                  <span className="min-w-0 flex-1 font-display text-[21px] font-bold leading-snug group-hover:text-accent">
                    {s.n === 0 && s.strays && !s.en ? t("hadith.unclassified") : s.title}
                  </span>
                  <span className="shrink-0 text-end text-[13px] text-muted tabular-nums" dir="ltr">
                    {n(s.first)}–{n(s.last)}
                  </span>
                </Link>
              </li>
            ))}
            {sections.isPending &&
              Array.from({ length: 8 }, (_, i) => (
                <li key={i} className="border-b border-rule py-4" aria-hidden="true">
                  <div className="skeleton h-6 w-48" />
                </li>
              ))}
          </ul>
          {sections.data && rows.length === 0 && <p className="py-6 text-muted">{t("hadith.noSectionMatch")}</p>}
        </>
      )}

      {book && !book.hasSections && (
        <ol className="mt-8">
          {forty.isError && <LoadErrorOrOffline onRetry={() => forty.refetch()} />}
          {(forty.data ?? []).map((h) => (
            <li key={h.number}>
              <Link to={`/hadith/${key}/${h.number}`} className="group flex items-baseline gap-4 border-b border-rule py-4">
                <span className="w-8 shrink-0 text-[14px] text-muted tabular-nums">{n(h.number)}</span>
                <span className="min-w-0 flex-1 truncate font-naskh text-[18px] leading-[1.9] group-hover:text-accent" lang="ar" dir="rtl">
                  {h.text}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
