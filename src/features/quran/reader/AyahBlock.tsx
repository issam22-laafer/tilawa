import { memo, useEffect, useMemo, useRef, Fragment } from "react";
import { useTranslation } from "react-i18next";
import { BookOpenText, Bookmark, Eye, Flag, MoreHorizontal, Play, WholeWord } from "lucide-react";
import { playSurah } from "@/features/player/engine";
import { toast } from "@/components/ui/Toast";
import type { Verse } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { useLibrary } from "@/features/library/store";
import { useSettings } from "@/features/settings/store";
import { useNumber, ayahNumber } from "@/lib/format";
import { PartHead, SignChip, signsHtml } from "@/features/quran/Signs";
import { useQuarter } from "@/lib/quarters";
import { isSajda, isSakta, sajdaWords } from "@/lib/signs";
import { openAyahSheet, useReaderUi } from "./readerUi";
import { ALL, MemoWord, useMemoReveal, wordHidden } from "./memo";
import { GradeRow } from "./MemoGrade";
import { tajweedWords } from "./tajweed";
import { currentKey, useReviewSession } from "@/features/library/reviewSession";
import { bookmarkAt, noteAt } from "@/features/library/savedAt";
import { isReciting, useMistakeWords, useRecite, useRecitedWord } from "@/features/recite/store";
import { markClass } from "@/features/recite/logic";

interface Props {
  verse: Verse;
  surah: number;
  surahName: string;
  translations: { name: string; text: string | undefined; rtl: boolean }[];
  fontFamily: string;
  wordByWord: boolean;
  /** Memorization mode on. */
  hideText: boolean;
  /** Tajweed-coloured text (safe HTML from tajweed.ts), when that option is on and loaded. */
  tajweedHtml?: string;
  flash: boolean;
}

/** -1 = not playing; 0 = playing without word data; >0 = current word position. */
function usePlayingWord(surah: number, ayah: number) {
  return usePlayer((s) => (s.surah === surah && s.ayah === ayah && s.status !== "idle" ? (s.word ?? 0) : -1));
}

export const AyahBlock = memo(function AyahBlock({
  verse,
  surah,
  translations,
  fontFamily,
  wordByWord,
  hideText: memoOn,
  flash,
  tajweedHtml,
}: Props) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const playing = usePlayingWord(surah, verse.verse_number);
  // The word being said: by the reciter, or by the reader (tasmee' by voice), whose mistakes stay marked.
  const said = Math.max(playing, useRecitedWord(surah, verse.verse_number));
  const mistakes = useMistakeWords(surah, verse.verse_number);
  const reciting = useRecite(isReciting);
  // The ayah open in the tafsir drawer or the action sheet: neutral "selected" surface.
  const selected = useReaderUi((u) => u.tafsirKey === verse.verse_key || u.sheet?.key === verse.verse_key);
  const bookmarked = useLibrary((s) => bookmarkAt(s, { surah, ayah: verse.verse_number }));
  const marked = useLibrary((s) => s.readingMark?.surah === surah && Math.floor(s.readingMark.ayah) === verse.verse_number);
  const noteKey = useLibrary((s) => noteAt(s, { surah, ayah: verse.verse_number }));
  const note = useLibrary((s) => (noteKey ? s.notes[noteKey] : undefined));
  const toggleBookmark = useLibrary((s) => s.toggleBookmark);
  const style = useSettings((s) => s.memoStyle);
  const hideWhileReciting = useSettings((s) => s.memoHideWhileReciting);
  const selfCheck = useSettings((s) => s.memoSelfCheck);
  const words = verse.words.filter((w) => w.char_type_name === "word");
  const part = useQuarter("hafs", verse.verse_key, verse.hizb_number);
  const ayahLabel = t("reader.ayahActionsN", { n: n(verse.verse_number) });

  // Memorization: how many words are revealed (shared with the mushaf and the ayah sheet; ALL = the whole ayah).
  const key = verse.verse_key;
  const revealed = useMemoReveal((s) => s.shown[key] ?? 0);
  const reveal = useMemoReveal((s) => s.reveal);
  const inSession = useReviewSession((s) => s.queue.includes(key));
  const underReview = useReviewSession((s) => currentKey(s) === key);
  // Tasmee': while this ayah is recited it stays hidden (memo.tsx reveals it once the reciter moves on).
  const recitedHidden = memoOn && hideWhileReciting && playing >= 0;
  const shown = recitedHidden ? 0 : revealed;
  const isHidden = (i: number) => memoOn && wordHidden(style, i, shown);
  const anyHidden = memoOn && words.some((_, i) => isHidden(i));
  const revealNextWord = () => {
    const next = words.findIndex((_, i) => isHidden(i));
    reveal(key, next < 0 ? ALL : next + 1);
  };
  // A tap on a hidden word shows the ayah up to that word (the next hidden word = a one-word hint); anywhere
  // else, the next word. «إظهار الآية» shows it all.
  const memoHandlers =
    anyHidden && !recitedHidden
      ? {
          onClick: (e: React.MouseEvent) => {
            const pos = Number((e.target as HTMLElement).closest<HTMLElement>("[data-w]")?.dataset.w);
            if (pos && isHidden(pos - 1)) reveal(key, pos);
            else revealNextWord();
          },
        }
      : {};
  // Graded outside a review session: bring the next ayah up, as the next card to recite.
  const onGraded = () => {
    if (inSession) return;
    setTimeout(() => document.getElementById(`ayah-${verse.verse_number + 1}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 450);
  };

  // With word timing, the words already recited take the accent colour.
  const wrong = useMemo(() => markClass(mistakes), [mistakes]);
  // The line over the words a sajdah is for.
  const lined = sajdaWords(key);
  const wordTone = (pos: number) => `${said > 0 && pos <= said ? "text-recite-text" : ""} ${wrong(pos)} ${lined.includes(pos) ? "sajda-line" : ""}`;

  // Tajweed text arrives as HTML with one <span data-w> per word. Where its word split differs from the reader's
  // (2 ayahs write two words as one), the numbers are dropped: no taps there rather than the wrong word's meaning.
  // One object per HTML string: React 19 rewrites innerHTML whenever this object changes, which would replace the
  // word spans (and drop their marks) on every render.
  const tajweed = useMemo(() => {
    if (!tajweedHtml) return null;
    return { __html: signsHtml((tajweedHtml.match(/data-w=/g)?.length ?? 0) === words.length ? tajweedHtml : tajweedHtml.replace(/ data-w="\d+"/g, "")) };
  }, [tajweedHtml, words.length]);
  // Word by word: the same colours, one word at a time (only when the split matches, as above).
  const tajweedPerWord = useMemo(() => {
    const w = tajweedHtml ? tajweedWords(tajweedHtml) : [];
    return w.length === words.length ? w.map((h) => ({ __html: signsHtml(h) })) : null;
  }, [tajweedHtml, words.length]);
  const tajweedRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    tajweedRef.current?.querySelectorAll<HTMLElement>("[data-w]").forEach((el) => {
      const pos = Number(el.dataset.w);
      el.classList.toggle("text-recite-text", said > 0 && pos <= said);
      el.classList.toggle("sajda-line", lined.includes(pos));
      for (const c of ["recite-mistake", "recite-doubt"]) el.classList.toggle(c, wrong(pos) === c);
    });
  }, [said, wrong, lined, tajweed, memoOn]);

  // Tapping the ayah-number marker opens the ayah's actions too, but only "⋯" is exposed to keyboards
  // and screen readers, so each ayah has one accessible control (the number stays readable as text).
  const marker = (
    <span
      data-marker={verse.verse_key}
      onClick={(e) => {
        e.stopPropagation();
        openAyahSheet(verse.verse_key, e.currentTarget);
      }}
      className="cursor-pointer whitespace-nowrap rounded-[6px] text-gold hover:bg-surface-2"
    >
      ﴿{ayahNumber(verse.verse_number)}﴾
    </span>
  );

  // Beside the number, so they never take a line of their own under the text.
  const chips = (
    <>
      {isSajda(verse.text_uthmani) && <SignChip kind="sajda" />}
      {isSakta(verse.text_uthmani) && <SignChip kind="sakta" />}
    </>
  );

  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };
  const iconBtn =
    "inline-flex h-9 w-9 items-center justify-center rounded-full text-text-2 hover:bg-surface-2 hover:text-text pointer-coarse:h-11 pointer-coarse:w-11";
  // Top row: the reference on the start side; Play, Bookmark, Tafsir and ⋯ on the end side (desktop: on hover
  // and keyboard focus; a saved ayah always shows its filled bookmark). Phones: ⋯ (or tap the ayah).
  const topRow = (
    <div className="mb-1 flex min-h-9 items-center justify-between gap-2 font-ui">
      <span className="flex items-center gap-1">
        <span className="text-[13px] tabular-nums text-text-3" dir="ltr">
          {n(surah)}:{n(verse.verse_number)}
        </span>
        {chips}
        {marked && <Flag size={15} strokeWidth={1.75} fill="currentColor" className="ms-1 text-accent" aria-label={t("reader.readingMark")} />}
        {bookmarked && (
          <button
            type="button"
            onClick={stop(() => {
              toggleBookmark(bookmarked.key);
              toast(t("reader.unbookmarked"), { action: { label: t("common.undo"), run: () => useLibrary.getState().putBack({ bookmark: bookmarked }) } });
            })}
            aria-label={t("reader.unbookmark")}
            title={t("reader.unbookmark")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-accent hover:bg-surface-2 pointer-coarse:h-11 pointer-coarse:w-11"
          >
            <Bookmark size={16} strokeWidth={1.5} fill="currentColor" aria-hidden="true" />
          </button>
        )}
      </span>
      <span className="-me-2 flex items-center">
        <span className="flex items-center hoverable:opacity-0 hoverable:group-hover/ayah:opacity-100 hoverable:group-focus-within/ayah:opacity-100 pointer-coarse:hidden">
          <button type="button" onClick={stop(() => void playSurah(surah, verse.verse_number))} aria-label={t("reader.playFrom")} title={t("reader.playFrom")} className={iconBtn}>
            <Play size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
          {!bookmarked && (
            <button
              type="button"
              onClick={stop(() => {
                toggleBookmark(verse.verse_key);
                toast(t("reader.bookmarked"), { action: { label: t("common.undo"), run: () => toggleBookmark(verse.verse_key) } });
              })}
              aria-label={t("reader.bookmark")}
              title={t("reader.bookmark")}
              className={iconBtn}
            >
              <Bookmark size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={stop(() => useReaderUi.getState().set({ tafsirRequest: verse.verse_key }))} aria-label={t("hero.tafsir")} title={t("hero.tafsir")} className={iconBtn}>
            <BookOpenText size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </span>
        {anyHidden && !recitedHidden && (
          <>
            {/* Next word: a tap on the text does it on touch screens; the button is for mouse and keyboard. */}
            <button type="button" onClick={stop(revealNextWord)} aria-label={t("memo.revealWord")} title={t("memo.revealWord")} className={`${iconBtn} pointer-coarse:hidden`}>
              <WholeWord size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={stop(() => reveal(key, ALL))}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-text-2 hover:bg-surface-2 hover:text-text pointer-coarse:h-11"
            >
              <Eye size={16} strokeWidth={1.6} aria-hidden="true" />
              {t("memo.revealAyah")}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openAyahSheet(verse.verse_key, e.currentTarget);
          }}
          aria-label={ayahLabel}
          title={ayahLabel}
          className={iconBtn}
        >
          <MoreHorizontal size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </span>
    </div>
  );

  const state = said >= 0 ? "ayah-playing" : selected || underReview ? "ayah-selected" : "";
  return (
    <article
      data-key={verse.verse_key}
      id={`ayah-${verse.verse_number}`}
      className={`ayah group/ayah relative -mx-3 border-b border-border px-3 pt-3 pb-6 ${state} ${flash ? "ayah-flash" : ""}`}
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 180px" }}
      aria-current={said >= 0 ? "true" : undefined}
    >
      {part && <PartHead part={part} />}
      {topRow}
      <div
        className={`quran-text text-text ${anyHidden ? "cursor-pointer select-none" : ""}`}
        // The size and the spacing come from the list around it (Surah.tsx): changing them redraws no ayah.
        style={{ fontFamily, fontSize: "var(--ayah-size)", lineHeight: "var(--ayah-line)" }}
        lang="ar"
        dir="rtl"
        title={anyHidden && !recitedHidden ? t("memo.tapHint") : undefined}
        {...memoHandlers}
      >
        {wordByWord ? (
          <div className="flex flex-wrap items-start gap-x-3 gap-y-4">
            {words.map((w, i) => (
              <span key={w.position} data-w={w.position} className="inline-flex flex-col items-center">
                <span className={wordTone(w.position)}>
                  {tajweedPerWord && !isHidden(i) ? <span dangerouslySetInnerHTML={tajweedPerWord[i]} /> : <MemoWord text={w.text_uthmani} hidden={isHidden(i)} style={style} />}
                </span>
                <span className={`font-ui text-[13px] leading-snug text-text-2 ${isHidden(i) ? "invisible" : ""}`} dir="ltr">
                  {w.translation?.text}
                </span>
              </span>
            ))}
            <span className="self-start">{marker}</span>
          </div>
        ) : tajweed && !memoOn ? (
          // Tajweed: coloured words (tappable, and recited words marked, through the data-w spans).
          <p>
            <span ref={tajweedRef} dangerouslySetInnerHTML={tajweed} />{" "}
            {marker}
          </p>
        ) : (
          <p>
            {words.map((w, i) => (
              <Fragment key={w.position}>
                <span data-w={w.position} className={wordTone(w.position)}>
                  <MemoWord text={w.text_uthmani} hidden={isHidden(i)} style={style} />
                </span>{" "}
              </Fragment>
            ))}
            {marker}
          </p>
        )}
      </div>

      {translations.map(
        (tr, i) =>
          tr.text && (
            <div key={i} className={`mt-3 max-w-[68ch] font-ui ${anyHidden ? "blur-sm" : ""}`} dir={tr.rtl ? "rtl" : "ltr"}>
              {translations.length > 1 && <p className="text-[13px] font-medium text-text-3">{tr.name}</p>}
              <p className="text-[16px] leading-[1.65] text-text-2 lg:text-[17px]">{tr.text}</p>
            </div>
          ),
      )}

      {note && (
        <button
          type="button"
          onClick={stop(() => useReaderUi.getState().set({ noteKey: noteKey! }))}
          className="mt-3 block w-full rounded-[var(--r-md)] bg-accent-tint px-3 py-2 text-start font-ui"
          aria-label={t("reader.editNote")}
          dir="auto"
        >
          <span className="line-clamp-2 text-[15px] text-text">{note.text}</span>
        </button>
      )}

      {/* Self-grading once the ayah is revealed: each answer shows when the ayah comes back (review.ts). Not while reciting: the rows would push the text down. */}
      {memoOn && (selfCheck || inSession) && !anyHidden && !recitedHidden && !reciting && <GradeRow verseKey={key} onGraded={onGraded} className="mt-4" />}
    </article>
  );
});
