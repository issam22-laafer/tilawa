import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SlidersHorizontal } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/Button";
import { BackArrow, Fwd } from "@/components/ui/Fwd";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { toast } from "@/components/ui/Toast";
import { HadithCard } from "@/features/hadith/HadithCard";
import { HadithDisplaySheet } from "@/features/hadith/DisplaySheet";
import {
  isNotFound,
  NO_FRENCH,
  translationEdition,
  useFortyBook,
  useHadithBook,
  useHadithItem,
  useHadithSection,
  useHadithSections,
  type Hadith,
} from "@/features/hadith/api";
import { bookName, parseHadithNumber, sectionTitle } from "@/features/hadith/meta";
import { translationOn, useHadithSettings } from "@/features/hadith/store";
import { useNumber } from "@/lib/format";
import NotFound from "./NotFound";

/** Out of range: back to the book with a short message (once). */
function OutOfRange({ book }: { book: string }) {
  const { t } = useTranslation();
  useEffect(() => {
    toast(t("hadith.noSuchNumber"));
  }, [t]);
  return <Navigate to={`/hadith/${book}`} replace />;
}

export default function HadithItem() {
  const { book: key, number: raw } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const num = parseHadithNumber(raw);
  const { book, isPending: bookPending } = useHadithBook(key);
  const pref = useHadithSettings((s) => s.showTranslation);
  const setHadith = useHadithSettings((s) => s.set);
  const tr = translationOn(pref, lang) ? translationEdition(lang, !NO_FRENCH.has(key ?? "")) : null;
  const forty = useFortyBook(book && !book.hasSections ? key : undefined, tr);
  const sections = useHadithSections(key, !!book?.hasSections);
  const maxNumber = sections.data ? Math.max(...sections.data.map((s) => s.last)) : null;
  const inRange = num != null && (maxNumber == null || num <= maxNumber);
  const item = useHadithItem(book?.hasSections && inRange ? book : null, num, tr);
  // The whole kitab, for exact neighbours (numbers have gaps) and an instant "read in context".
  const section = useHadithSection(item.data ? book : null, item.data?.section ?? null, tr);
  const [displayOpen, setDisplayOpen] = useState(false);

  const h: Hadith | undefined = book?.hasSections ? item.data : forty.data?.find((x) => x.number === num);
  const list = book?.hasSections ? section.data : forty.data;
  const at = h && list ? list.findIndex((x) => x.number === h.number) : -1;
  const prev = at > 0 ? list![at - 1] : null;
  const next = at >= 0 && at < list!.length - 1 ? list![at + 1] : null;

  useEffect(() => {
    if (book && h) setHadith({ last: { book: book.key, section: book.hasSections ? h.section : undefined, number: h.number, at: Date.now() } });
  }, [book, h, setHadith]);

  if (num == null || (!bookPending && !book)) return <NotFound />;
  if (book && !book.hasSections && forty.data && !h) return num > forty.data.length ? <OutOfRange book={book.key} /> : <NotFound />;
  if (book?.hasSections && maxNumber != null && !inRange) return <OutOfRange book={book.key} />;
  if (item.isError && isNotFound(item.error)) return <NotFound />;

  const sec = h && sections.data ? sections.data.find((s) => s.n === h.section) : null;

  return (
    <section className="mx-auto max-w-[760px] pt-8 sm:pt-10">
      {book && <title>{`${t("hadith.hadithN", { n: n(num) })} · ${bookName(book, lang)} · ${t("site.name")}`}</title>}
      {h && <meta name="description" content={h.text.slice(0, 160)} />}
      <p className="crumb flex flex-wrap items-center gap-x-2 text-[14px] text-muted">
        <Link to={`/hadith/${key}`} className="link text-muted">
          <BackArrow />
          {book ? bookName(book, lang) : t("nav.hadith")}
        </Link>
        {sec && key && (
          <>
            <span aria-hidden="true">·</span>
            <Link to={`/hadith/${key}/section/${sec.n}?h=${num}`} className="link text-muted">
              {sectionTitle(key, sec, lang, n, t)}
            </Link>
          </>
        )}
      </p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-bold">{t("hadith.hadithN", { n: n(num) })}</h1>
        <Button size="sm" variant="ghost" icon={<SlidersHorizontal size={16} strokeWidth={1.6} />} onClick={() => setDisplayOpen(true)} aria-label={t("hadith.display")}>
          <span className="max-sm:sr-only">{t("hadith.display")}</span>
        </Button>
      </div>

      {book && h ? (
        <HadithCard h={h} book={book} contextLink />
      ) : item.isError || forty.isError ? (
        <LoadErrorOrOffline onRetry={() => (book?.hasSections ? item.refetch() : forty.refetch())} offlineKey="hadith.offlineSection" />
      ) : (
        <div className="space-y-3 border-b border-rule py-6" aria-hidden="true">
          <div className="skeleton h-8 w-8 rounded-full" />
          <div className="skeleton h-5 w-full" />
          <div className="skeleton h-5 w-11/12" />
          <div className="skeleton h-5 w-2/3" />
        </div>
      )}

      {h && book?.hasSections && sec && (
        <p className="mt-6">
          <Link to={`/hadith/${key}/section/${sec.n}?h=${h.number}`} className={buttonClass("secondary", "sm")}>
            {t("hadith.readInContext")}
            <Fwd />
          </Link>
        </p>
      )}

      {(prev || next) && (
        <nav className="mt-10 flex items-center justify-between gap-3" aria-label={t("hadith.hadithNav")}>
          {prev ? (
            <Link to={`/hadith/${key}/${prev.number}`} className={buttonClass("secondary", "sm")}>
              <BackArrow />
              {t("hadith.hadithN", { n: n(prev.number) })}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={`/hadith/${key}/${next.number}`} className={buttonClass("secondary", "sm")}>
              {t("hadith.hadithN", { n: n(next.number) })}
              <Fwd />
            </Link>
          )}
        </nav>
      )}
      <HadithDisplaySheet open={displayOpen} onOpenChange={setDisplayOpen} />
    </section>
  );
}
