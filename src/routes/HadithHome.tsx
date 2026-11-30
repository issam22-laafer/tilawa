import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Fwd } from "@/components/ui/Fwd";
import { ROWS_GRID } from "@/features/quran/IndexRows";
import { HadithCard } from "@/features/hadith/HadithCard";
import { useDailyPool, useHadithBooks, type Hadith } from "@/features/hadith/api";
import { bookAuthor, bookName } from "@/features/hadith/meta";
import { useHadithSettings } from "@/features/hadith/store";
import { useNumber } from "@/lib/format";

/** Same hadith for everyone on a given calendar day; works offline (bundled pool). */
function dayIndex(len: number, d = new Date()) {
  const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return ((days % len) + len) % len;
}

export function useHadithOfTheDay() {
  const pool = useDailyPool();
  const books = useHadithBooks();
  const pick = pool.data?.length ? pool.data[dayIndex(pool.data.length)] : null;
  const book = pick ? (books.data?.find((b) => b.key === pick.book) ?? null) : null;
  const h: Hadith | null = pick ? { book: pick.book, number: pick.number, arabicNumber: null, section: pick.section, text: pick.text, grades: [] } : null;
  return { h, book, isPending: pool.isPending || books.isPending, isError: pool.isError || books.isError };
}

export default function HadithHome() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const books = useHadithBooks();
  const daily = useHadithOfTheDay();
  const last = useHadithSettings((s) => s.last);
  const lastBook = last ? books.data?.find((b) => b.key === last.book) : null;

  return (
    <section className="pt-10 sm:pt-14">
      <title>{`${t("nav.hadith")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("hadith.metaDescription")} />
      <h1 className="font-display text-[26px] font-bold">{t("hadith.heading")}</h1>
      <p className="mt-1 text-[14px] text-muted">{t("hadith.intro")}</p>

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

      <section className="mt-10" aria-labelledby="daily-h">
        <h2 id="daily-h" className="text-[14px] text-muted">
          {t("hadith.ofTheDay")}
        </h2>
        {daily.h && daily.book ? (
          <HadithCard h={daily.h} book={daily.book} link />
        ) : daily.isError ? (
          <p className="py-6 text-error">{t("common.loadError")}</p>
        ) : (
          <div className="space-y-3 border-b border-rule py-6" aria-hidden="true">
            <div className="skeleton h-5 w-full" />
            <div className="skeleton h-5 w-11/12" />
            <div className="skeleton h-5 w-2/3" />
          </div>
        )}
      </section>

      <section className="mt-14" aria-labelledby="books-h">
        <h2 id="books-h" className="border-b border-rule pb-3 font-display text-[22px] font-bold">
          {t("hadith.collections")}
        </h2>
        {books.isError && <p className="py-6 text-error">{t("common.loadError")}</p>}
        <ul className={ROWS_GRID}>
          {(books.data ?? []).map((b) => (
            <li key={b.key}>
              <Link to={`/hadith/${b.key}`} className="group flex items-baseline gap-4 border-b border-rule py-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[23px] font-bold leading-snug group-hover:text-accent">{bookName(b, lang)}</span>
                  <span className="block truncate text-[13px] text-muted">
                    {lang === "ar" ? b.en : b.ar}
                    {bookAuthor(b, lang) ? ` · ${bookAuthor(b, lang)}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-end text-[13px] text-muted tabular-nums">
                  {t("hadith.countN", { count: b.hadithCount, n: n(b.hadithCount) })}
                  {!b.hasSections && <span className="block text-accent">{t("hadith.offlineReady")}</span>}
                </span>
              </Link>
            </li>
          ))}
          {books.isPending &&
            Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="border-b border-rule py-4" aria-hidden="true">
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
