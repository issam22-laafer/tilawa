import { lazy, memo, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Copy, ImageIcon, Link2, MoreHorizontal, BookOpenText } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { useNumber } from "@/lib/format";
import type { Hadith, HadithBook } from "./api";
import { bookName, copyText, gradeLabel, gradeTone, sourceLine, splitIsnad } from "./meta";
import { useHadithSettings } from "./store";

const HadithImage = lazy(() => import("./HadithImage"));

const hadithPath = (h: Pick<Hadith, "book" | "number">) => `/hadith/${h.book}/${h.number}`;

/** Status from the data: "Sahih" for Bukhari/Muslim as a collection; otherwise each grader's grade. */
export function GradeBadges({ h, book }: { h: Hadith; book: HadithBook }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  if (book.collectionStatus === "sahih")
    return (
      <span className="inline-flex items-center rounded-full border border-accent px-2.5 py-0.5 text-[13px] font-medium text-accent" title={t("hadith.sahihCollectionHint")}>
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
          <li
            key={i}
            className={`inline-flex items-baseline gap-1 rounded-full border px-2.5 py-0.5 text-[13px] ${
              tone === "good" ? "border-accent text-accent" : tone === "weak" ? "border-warn text-warn" : "border-line text-muted"
            }`}
          >
            <span>{l.grade}</span>
            <span className="text-faint">· {l.name}</span>
          </li>
        );
      })}
    </ul>
  );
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
  const copy = async (withRef: boolean) => {
    await navigator.clipboard.writeText(withRef ? copyText(h.text, book, h.number, h.grades, lang, n, t) : h.text.trim());
    toast(t("hadith.copied"));
    close();
  };
  const share = async () => {
    const url = `${location.origin}${hadithPath(h)}`;
    const title = sourceLine(book, h.number, lang, n, t);
    close();
    if (navigator.share) {
      try {
        await navigator.share({ title, text: copyText(h.text, book, h.number, h.grades, lang, n, t), url });
        return;
      } catch {
        return;
      }
    }
    await navigator.clipboard.writeText(url);
    toast(t("hero.copied"));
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
 * One hadith: number, Arabic text (Noto Naskh; chain muted when "show isnad" is off), source line,
 * grade badges, optional translation, and an always-visible "⋯" for actions.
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
  /** Number links to the single-hadith page. */
  link?: boolean;
  contextLink?: boolean;
}) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const showIsnad = useHadithSettings((s) => s.showIsnad);
  const size = useHadithSettings((s) => s.size);
  const [open, setOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const id = `h-${book.key}-${String(h.number).replace(".", "-")}`;
  // The chain (sanad) is always set apart in colour: accent when shown, muted when de-emphasised.
  const { isnad, matn } = splitIsnad(h.text);
  const showArabicNo = h.arabicNumber != null && h.arabicNumber !== h.number;
  const numberBadge = (
    <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-line px-2 text-[13px] tabular-nums text-ink">{n(h.number)}</span>
  );

  return (
    <article
      data-hadith={h.number}
      aria-labelledby={`${id}-src`}
      className={`border-b border-rule py-6 ${highlight ? "ayah-flash" : ""}`}
      style={{ scrollMarginTop: "calc(var(--header-h, 0px) + var(--toolbar-h, 0px) + 12px)" }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {link ? (
            <Link to={hadithPath(h)} aria-label={t("hadith.openN", { n: n(h.number) })} className="hover:text-accent">
              {numberBadge}
            </Link>
          ) : (
            numberBadge
          )}
          {showArabicNo && <span className="text-[13px] text-faint">{t("hadith.arabicNumber", { n: n(h.arabicNumber!) })}</span>}
        </div>
        <IconButton label={t("hadith.actionsN", { n: n(h.number) })} className="-me-2" onClick={() => setOpen(true)}>
          <MoreHorizontal {...ICON} />
        </IconButton>
      </div>

      {h.text.trim() ? (
        <p className="mt-3 font-naskh leading-[2] text-ink" style={{ fontSize: size }} lang="ar" dir="rtl">
          {isnad && (
            <span className={showIsnad ? "text-accent" : "text-muted"} title={t("hadith.sanad")}>
              {isnad}
            </span>
          )}
          {matn}
        </p>
      ) : (
        <p className="mt-3 text-[15px] text-muted">{t("hadith.textMissing")}</p>
      )}
      {h.plain && <p className="mt-1 text-[13px] text-faint">{t("hadith.plainEdition")}</p>}

      {h.translation && (
        <p className="hadith-tr mt-3 text-[15px] leading-[1.8] text-muted" dir="ltr" lang={lang === "fr" ? "fr" : "en"}>
          {h.translation}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <p id={`${id}-src`} className="text-[13px] font-medium text-muted">
          {bookName(book, lang)} · {t("hadith.numberN", { n: n(h.number) })}
        </p>
        <GradeBadges h={h} book={book} />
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
