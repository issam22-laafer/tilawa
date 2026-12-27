import { Fragment, lazy, memo, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Bookmark as BookmarkIcon, Copy, ImageIcon, Link2, MoreHorizontal, BookOpenText, ScrollText } from "lucide-react";
import { useLibrary } from "@/features/library/store";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { buttonClass } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { useNumber } from "@/lib/format";
import type { Hadith, HadithBook } from "./api";
import { bookName, copyText, gradeLabel, gradeTone, sourceLine, splitIsnad, splitQuotes } from "./meta";
import { useHadithSettings } from "./store";

const HadithImage = lazy(() => import("./HadithImage"));

const hadithPath = (h: Pick<Hadith, "book" | "number">) => `/hadith/${h.book}/${h.number}`;

/** Grade outlines (kit): sahih green, hasan honey, everything else muted. Always the word as well as the colour. */
const TONE: Record<string, string> = {
  sahih: "border-[color-mix(in_oklab,var(--accent)_55%,transparent)] text-accent",
  hasan: "border-[color-mix(in_oklab,var(--honey)_60%,transparent)] text-honey",
};
const MUTED_TONE = "border-border-input text-muted";
/** Status from the data: "Sahih" for Bukhari/Muslim as a collection; otherwise each grader's grade. */
export function GradeBadges({ h, book }: { h: Hadith; book: HadithBook }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  if (book.collectionStatus === "sahih")
    return (
      <span className="inline-flex h-6 items-center rounded-full border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] px-2.5 text-[13px] font-medium text-accent" title={t("hadith.sahihCollectionHint")}>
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
          <li key={i} data-tone={tone} className={`inline-flex min-h-6 items-baseline gap-1 rounded-full border px-2.5 py-0.5 text-[13px] ${TONE[tone] ?? MUTED_TONE}`}>
            <span className="font-medium">{l.grade}</span>
            <span>· {l.name}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Save / unsave a hadith to the Library (its start is kept, so the list works offline). */
export function SaveHadithButton({ h }: { h: Hadith }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const saved = useLibrary((s) => s.savedHadith.some((x) => x.key === `${h.book}:${h.number}`));
  const toggle = useLibrary((s) => s.toggleHadith);
  return (
    <IconButton
      label={saved ? t("hadith.unsave") : t("hadith.save")}
      aria-pressed={saved}
      className={saved ? "text-accent" : ""}
      onClick={() => {
        toggle(h);
        toast(saved ? t("hadith.unsaved") : t("hadith.saved", { n: n(h.number) }));
      }}
    >
      <BookmarkIcon size={20} strokeWidth={1.5} fill={saved ? "currentColor" : "none"} />
    </IconButton>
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
  const row = "flex min-h-12 w-full items-center gap-3 rounded-[var(--r-md)] px-3 text-start text-[15px] hover:bg-surface-2";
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
  hero = false,
}: {
  h: Hadith;
  book: HadithBook;
  highlight?: boolean;
  /** The source line links to the single-hadith page. */
  link?: boolean;
  contextLink?: boolean;
  /**
   * Hadith of the day: one tinted card, centred column. The saying leads (Noto Naskh, 20–26px with the width),
   * the chain sits quietly above it, and the source, grade and actions share one footer under a hairline.
   */
  hero?: boolean;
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

  // Book + number, with a 20px icon in the section accent (the header of every content card; the hero's footer).
  const sourceLabel = (
    <p id={`${id}-src`} className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-text-2">
      <ScrollText size={20} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
      <span className="flex min-w-0 flex-wrap items-center gap-x-2">
        {link ? (
          <Link to={hadithPath(h)} aria-label={t("hadith.openN", { n: n(h.number) })} className="-my-3 min-w-0 py-3 leading-snug hover:text-accent hover:underline">
            {source}
          </Link>
        ) : (
          <span className="min-w-0 leading-snug">{source}</span>
        )}
        {showArabicNo && <span className="shrink-0 text-[13px] font-normal text-text-3">{t("hadith.arabicNumber", { n: n(h.arabicNumber!) })}</span>}
      </span>
    </p>
  );
  const moreButton = (
    <IconButton label={t("hadith.actionsN", { n: n(h.number) })} className={hero ? "" : "-me-2"} onClick={() => setOpen(true)}>
      <MoreHorizontal {...ICON} />
    </IconButton>
  );
  const toggleIsnad = (extra = "") => (
    <button
      type="button"
      aria-expanded={showIsnad}
      onClick={() => setHadith({ showIsnad: !showIsnad })}
      className={hero ? "inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-text-2 underline-offset-4 hover:text-accent hover:underline" : buttonClass("ghost", "sm", `shrink-0 ${extra}`)}
    >
      {showIsnad ? t("hadith.hideSanad") : t("hadith.showSanad")}
    </button>
  );

  return (
    <article
      data-hadith={h.number}
      aria-labelledby={`${id}-src`}
      className={`${hero ? "rounded-[var(--r-lg)] bg-accent-tint px-5 pt-6 pb-3 text-center sm:px-8 md:px-12 md:pt-8" : "card p-4 md:p-5"} ${highlight ? "ayah-flash" : ""}`}
      style={{ scrollMarginTop: "calc(var(--header-h, 0px) + var(--toolbar-h, 0px) + 12px)" }}
    >
      {!hero && (
        // Several graders take a line of their own on a phone, or they squeeze the name of the book.
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
          <span className="min-w-0 flex-1">{sourceLabel}</span>
          <span className={h.grades.length > 1 ? "max-md:order-last max-md:w-full" : ""}>
            <GradeBadges h={h} book={book} />
          </span>
          {moreButton}
        </div>
      )}

      {h.text.trim() ? (
        <>
          {/* Isnad, set apart: collapsed, one quiet line ending with "…" beside its toggle (two centred lines in the
              hero); expanded, the full chain with the toggle under it, so the text never wraps in a narrow column. */}
          {isnad &&
            (hero ? (
              <div className="mx-auto max-w-[640px]">
                <p className={`font-naskh text-[15px] leading-[1.9] text-text-2 ${showIsnad ? "" : "line-clamp-2"}`} lang="ar" dir="rtl" title={t("hadith.sanad")}>
                  {isnad}
                </p>
                {toggleIsnad()}
              </div>
            ) : showIsnad ? (
              <div className="mt-2">
                <p className="font-naskh text-[16px] leading-[1.9] text-text-2" lang="ar" dir="rtl" title={t("hadith.sanad")}>
                  {isnad}
                </p>
                {toggleIsnad("mt-1")}
              </div>
            ) : (
              <div className="mt-2 flex items-baseline gap-2">
                <p className="min-w-0 flex-1 truncate font-naskh text-[16px] leading-[1.9] text-text-2" lang="ar" dir="rtl" title={t("hadith.sanad")}>
                  {isnad}
                </p>
                {toggleIsnad()}
              </div>
            ))}
          <p
            className={`font-naskh text-text ${hero ? "mx-auto mt-3 max-w-[720px] text-[clamp(20px,5.2vw,26px)] leading-[2]" : "measure mt-2 leading-[1.95]"}`}
            style={hero ? undefined : { fontSize: size }}
            lang="ar"
            dir="rtl"
          >
            {parts.map((p, i) =>
              !p.quote ? (
                <Fragment key={i}>{p.text}</Fragment>
              ) : p.text.length > 160 ? (
                // A long saying gets a rule on the start side instead of a tinted block of text.
                <span key={i} className="my-2 block border-s-[3px] border-accent ps-3">
                  {p.text}
                </span>
              ) : (
                <Fragment key={i}>{p.text}</Fragment>
              ),
            )}
          </p>
        </>
      ) : (
        <p className="mt-3 text-[15px] text-text-2">{t("hadith.textMissing")}</p>
      )}
      {h.plain && <p className="mt-1 text-[13px] text-text-3">{t("hadith.plainEdition")}</p>}

      {h.translation && (
        <p
          className={`hadith-tr mt-3 max-w-[68ch] text-[16px] leading-[1.65] text-text-2 ${hero ? "mx-auto" : "border-t border-border pt-3"}`}
          dir="ltr"
          lang={lang === "fr" ? "fr" : "en"}
        >
          {h.translation}
        </p>
      )}

      {/* Hero footer: source and grade on the start side, actions on the end side; on a phone they wrap to two rows. */}
      {hero && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[color-mix(in_oklab,var(--accent)_20%,transparent)] pt-2 text-start">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-1">
            {sourceLabel}
            <GradeBadges h={h} book={book} />
          </div>
          {h.text.trim() && (
            <div className="-me-2 ms-auto flex items-center">
              <SaveHadithButton h={h} />
              <IconButton label={t("hadith.copyWithSource")} onClick={() => void copy(true)}>
                <Copy size={20} strokeWidth={1.5} />
              </IconButton>
              <IconButton label={t("hadith.share")} onClick={() => void share()}>
                <Link2 size={20} strokeWidth={1.5} />
              </IconButton>
              <IconButton label={t("hadith.image")} onClick={() => setImageOpen(true)}>
                <ImageIcon size={20} strokeWidth={1.5} />
              </IconButton>
              {moreButton}
            </div>
          )}
        </div>
      )}

      {!hero && h.text.trim() && (
        <div className="-mx-2 mt-3 flex items-center gap-0.5">
          <SaveHadithButton h={h} />
          <IconButton label={t("hadith.copyWithSource")} onClick={() => void copy(true)}>
            <Copy size={20} strokeWidth={1.5} />
          </IconButton>
          <IconButton label={t("hadith.share")} onClick={() => void share()}>
            <Link2 size={20} strokeWidth={1.5} />
          </IconButton>
          <IconButton label={t("hadith.image")} onClick={() => setImageOpen(true)}>
            <ImageIcon size={20} strokeWidth={1.5} />
          </IconButton>
        </div>
      )}

      {open && <HadithActions h={h} book={book} open={open} onOpenChange={setOpen} onImage={() => setImageOpen(true)} contextLink={contextLink} />}
      {imageOpen && (
        <Suspense fallback={null}>
          <HadithImage h={h} book={book} open={imageOpen} onOpenChange={setImageOpen} />
        </Suspense>
      )}
    </article>
  );
});
