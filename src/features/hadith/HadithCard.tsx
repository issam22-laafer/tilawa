import { Fragment, lazy, memo, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Copy, ImageIcon, Link2, MoreHorizontal, BookOpenText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { useNumber } from "@/lib/format";
import type { Hadith, HadithBook } from "./api";
import { bookName, copyText, gradeLabel, gradeTone, sourceLine, splitIsnad, splitQuotes, type GradeTone } from "./meta";
import { useHadithSettings } from "./store";

const HadithImage = lazy(() => import("./HadithImage"));

const hadithPath = (h: Pick<Hadith, "book" | "number">) => `/hadith/${h.book}/${h.number}`;

/** Grade colours: sahih green, hasan teal, weak amber, fabricated / very weak red, unknown neutral. */
const GRADE: Record<GradeTone, string> = {
  sahih: "bg-quran-tint text-on-quran-tint",
  hasan: "bg-prayer-tint text-on-prayer-tint",
  weak: "bg-warn-tint text-warn",
  fabricated: "bg-error-tint text-error",
  neutral: "border border-line text-muted",
};

/** Status from the data: "Sahih" for Bukhari/Muslim as a collection; otherwise each grader's grade. */
export function GradeBadges({ h, book }: { h: Hadith; book: HadithBook }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  if (book.collectionStatus === "sahih")
    return (
      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-medium ${GRADE.sahih}`} title={t("hadith.sahihCollectionHint")}>
        {t("hadith.sahih")}
      </span>
    );
  if (!h.grades.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={t("hadith.grades")}>
      {h.grades.map((g, i) => {
        const l = gradeLabel(g, lang);
        const tone = gradeTone(g.grade);
        return (
          <li key={i} className={`inline-flex items-baseline gap-1 rounded-full px-2.5 py-0.5 text-[13px] ${GRADE[tone]}`}>
            <span className="font-medium">{l.grade}</span>
            <span>· {l.name}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Copy (text, or text + source) and share (system sheet, else copy the link). */
function useHadithShare(h: Hadith, book: HadithBook) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const copy = async (withRef: boolean) => {
    await navigator.clipboard.writeText(withRef ? copyText(h.text, book, h.number, h.grades, lang, n, t) : h.text.trim());
    toast(t("hadith.copied"));
  };
  const share = async () => {
    const url = `${location.origin}${hadithPath(h)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: sourceLine(book, h.number, lang, n, t), text: copyText(h.text, book, h.number, h.grades, lang, n, t), url });
      } catch {
        /* cancelled */
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    toast(t("hero.copied"));
  };
  return { copy, share };
}

/** Actions for one hadith (same pattern as the ayah sheet): copy, share, read in context. */
export function HadithActions({
  h,
  book,
  open,
  onOpenChange,
  onImage,
  contextLink = true,
}: {
  h: Hadith;
  book: HadithBook;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onImage: () => void;
  contextLink?: boolean;
}) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const close = () => onOpenChange(false);
  const { copy: copyRaw, share: shareRaw } = useHadithShare(h, book);
  const copy = async (withRef: boolean) => {
    close();
    await copyRaw(withRef);
  };
  const share = async () => {
    close();
    await shareRaw();
  };
  const row = "flex min-h-12 w-full items-center gap-3 rounded-[8px] px-3 text-start text-[15px] hover:bg-ink/[.05]";
  return (
    <Sheet open={open} onOpenChange={onOpenChange} variant="center" title={sourceLine(book, h.number, lang, n, t)}>
      <div className="-mx-3">
        <button type="button" className={row} onClick={() => void copy(false)} data-autofocus>
          <Copy {...ICON} size={18} aria-hidden="true" />
          {t("hadith.copyText")}
        </button>
        <button type="button" className={row} onClick={() => void copy(true)}>
          <Copy {...ICON} size={18} aria-hidden="true" />
          {t("hadith.copyWithSource")}
        </button>
        <button type="button" className={row} onClick={() => void share()}>
          <Link2 {...ICON} size={18} aria-hidden="true" />
          {t("hadith.share")}
        </button>
        {h.text.trim() && (
          <button
            type="button"
            className={row}
            onClick={() => {
              close();
              onImage();
            }}
          >
            <ImageIcon {...ICON} size={18} aria-hidden="true" />
            {t("hadith.image")}
          </button>
        )}
        {contextLink && book.hasSections && (
          <Link to={`/hadith/${book.key}/section/${h.section}?h=${h.number}`} className={row} onClick={close}>
            <BookOpenText {...ICON} size={18} aria-hidden="true" />
            {t("hadith.readInContext")}
          </Link>
        )}
      </div>
    </Sheet>
  );
}

/**
 * One hadith: book + number (hadith hue), the chain of narrators set apart (own colour, smaller,
 * collapsible and remembered), the matn in naskh with the Prophet's quoted words tinted, grade badges,
 * optional translation, then copy / share / image (labels from md) and "⋯" for the rest.
 */
export const HadithCard = memo(function HadithCard({
  h,
  book,
  highlight = false,
  link = false,
  contextLink = true,
}: {
  h: Hadith;
  book: HadithBook;
  highlight?: boolean;
  /** The source line links to the single-hadith page. */
  link?: boolean;
  contextLink?: boolean;
}) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const showIsnad = useHadithSettings((s) => s.showIsnad);
  const setHadith = useHadithSettings((s) => s.set);
  const size = useHadithSettings((s) => s.size);
  const [open, setOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const { copy, share } = useHadithShare(h, book);
  const id = `h-${book.key}-${String(h.number).replace(".", "-")}`;
  const { isnad, matn } = splitIsnad(h.text);
  const parts = splitQuotes(matn);
  const showArabicNo = h.arabicNumber != null && h.arabicNumber !== h.number;
  const source = `${bookName(book, lang)} · ${t("hadith.numberN", { n: n(h.number) })}`;

  return (
    <article
      data-hadith={h.number}
      aria-labelledby={`${id}-src`}
      className={`border-b border-rule py-6 ${highlight ? "ayah-flash" : ""}`}
      style={{ scrollMarginTop: "calc(var(--header-h, 0px) + var(--toolbar-h, 0px) + 12px)" }}
    >
      <div className="flex items-center justify-between gap-3">
        <p id={`${id}-src`} className="flex min-w-0 items-baseline gap-2 text-[14px] font-semibold text-hadith">
          {link ? (
            <Link to={hadithPath(h)} aria-label={t("hadith.openN", { n: n(h.number) })} className="truncate hover:underline">
              {source}
            </Link>
          ) : (
            <span className="truncate">{source}</span>
          )}
          {showArabicNo && <span className="shrink-0 text-[13px] font-normal text-muted">{t("hadith.arabicNumber", { n: n(h.arabicNumber!) })}</span>}
        </p>
        <IconButton label={t("hadith.actionsN", { n: n(h.number) })} className="-me-2" onClick={() => setOpen(true)}>
          <MoreHorizontal {...ICON} />
        </IconButton>
      </div>

      {h.text.trim() ? (
        <>
          {isnad && (
            <button
              type="button"
              aria-expanded={showIsnad}
              onClick={() => setHadith({ showIsnad: !showIsnad })}
              className="mt-2 min-h-8 text-[13px] text-isnad underline decoration-line underline-offset-4 hover:decoration-current pointer-coarse:min-h-11"
            >
              {showIsnad ? t("hadith.hideSanad") : t("hadith.showSanad")}
            </button>
          )}
          <p className="mt-1 font-naskh leading-[2.1] text-ink" style={{ fontSize: size }} lang="ar" dir="rtl">
            {isnad && showIsnad && (
              <span className="text-[0.85em] text-isnad" title={t("hadith.sanad")}>
                {isnad}
              </span>
            )}
            {parts.map((p, i) =>
              !p.quote ? (
                <Fragment key={i}>{p.text}</Fragment>
              ) : p.text.length > 160 ? (
                // A long saying gets a rule on the start side instead of a tinted block of text.
                <span key={i} className="my-2 block border-s-[3px] border-hadith ps-3 text-on-hadith-tint">
                  {p.text}
                </span>
              ) : (
                <span key={i} className="rounded-[4px] bg-hadith-tint px-1 text-on-hadith-tint [-webkit-box-decoration-break:clone] [box-decoration-break:clone]">
                  {p.text}
                </span>
              ),
            )}
          </p>
        </>
      ) : (
        <p className="mt-3 text-[15px] text-muted">{t("hadith.textMissing")}</p>
      )}
      {h.plain && <p className="mt-1 text-[13px] text-faint">{t("hadith.plainEdition")}</p>}

      {h.translation && (
        <p className="hadith-tr mt-3 text-[15px] leading-[1.8] text-muted" dir="ltr" lang={lang === "fr" ? "fr" : "en"}>
          {h.translation}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <GradeBadges h={h} book={book} />
        {h.text.trim() && (
          <div className="-me-3 ms-auto flex items-center gap-1">
            <Button variant="ghost" size="sm" icon={<Copy size={16} strokeWidth={1.6} />} aria-label={t("hadith.copyWithSource")} onClick={() => void copy(true)}>
              <span className="max-md:sr-only">{t("reader.copy")}</span>
            </Button>
            <Button variant="ghost" size="sm" icon={<Link2 size={16} strokeWidth={1.6} />} aria-label={t("hadith.share")} onClick={() => void share()}>
              <span className="max-md:sr-only">{t("hadith.share")}</span>
            </Button>
            <Button variant="ghost" size="sm" icon={<ImageIcon size={16} strokeWidth={1.6} />} aria-label={t("hadith.image")} onClick={() => setImageOpen(true)}>
              <span className="max-md:sr-only">{t("hadith.image")}</span>
            </Button>
          </div>
        )}
      </div>

      {open && <HadithActions h={h} book={book} open={open} onOpenChange={setOpen} onImage={() => setImageOpen(true)} contextLink={contextLink} />}
      {imageOpen && (
        <Suspense fallback={null}>
          <HadithImage h={h} book={book} open={imageOpen} onOpenChange={setImageOpen} />
        </Suspense>
      )}
    </article>
  );
});
