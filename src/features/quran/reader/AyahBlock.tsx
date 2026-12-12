import { memo, useEffect, useMemo, useRef, useState, Fragment } from "react";
import { useTranslation } from "react-i18next";
import { BookOpenText, Bookmark, MoreHorizontal, Play, WholeWord } from "lucide-react";
import { playSurah } from "@/features/player/engine";
import { toast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import type { Verse } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { useLibrary } from "@/features/library/store";
import { LINE_HEIGHT, useSettings } from "@/features/settings/store";
import { useNumber, ayahNumber } from "@/lib/format";
import { openAyahSheet, useReaderUi } from "./readerUi";
import { MemoWord, wordHidden } from "./memo";

interface Props {
  verse: Verse;
  surah: number;
  surahName: string;
  translations: { name: string; text: string | undefined; rtl: boolean }[];
  fontFamily: string;
  fontSize: number;
  wordByWord: boolean;
  /** Memorization mode on. */
  hideText: boolean;
  /** Tajweed-coloured text (safe HTML from tajweed.ts), when that option is on and loaded. */
  tajweedHtml?: string;
  flash: boolean;
}

const ALL = Number.POSITIVE_INFINITY;

/** -1 = not playing; 0 = playing without word data; >0 = current word position. */
function usePlayingWord(surah: number, ayah: number) {
  return usePlayer((s) => (s.surah === surah && s.ayah === ayah && s.status !== "idle" ? (s.word ?? 0) : -1));
}

export const AyahBlock = memo(function AyahBlock({
  verse,
  surah,
  translations,
  fontFamily,
  fontSize,
  wordByWord,
  hideText: memoOn,
  flash,
  tajweedHtml,
}: Props) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const playing = usePlayingWord(surah, verse.verse_number);
  // The ayah open in the tafsir drawer or the action sheet: neutral "selected" surface.
  const selected = useReaderUi((u) => u.tafsirKey === verse.verse_key || u.sheet?.key === verse.verse_key);
  const bookmarked = useLibrary((s) => s.bookmarks.some((b) => b.key === verse.verse_key));
  const note = useLibrary((s) => s.notes[verse.verse_key]);
  const toggleBookmark = useLibrary((s) => s.toggleBookmark);
  const lastGrade = useLibrary((s) => s.review[verse.verse_key]?.last);
  const grade = useLibrary((s) => s.grade);
  const style = useSettings((s) => s.memoStyle);
  const lineSpacing = useSettings((s) => s.lineSpacing) ?? "normal";
  const hideWhileReciting = useSettings((s) => s.memoHideWhileReciting);
  const selfCheck = useSettings((s) => s.memoSelfCheck);
  const words = verse.words.filter((w) => w.char_type_name === "word");
  const ayahLabel = t("reader.ayahActionsN", { n: n(verse.verse_number) });

  // Memorization: how many words are revealed (ALL = the whole ayah).
  const [revealed, setRevealed] = useState(0);
  useEffect(() => setRevealed(0), [memoOn, style]); // a new session (or style) starts hidden again
  // Tasmee': while this ayah is recited it stays hidden; once the reciter moves on, it is revealed.
  const recitedHidden = memoOn && hideWhileReciting && playing >= 0;
  const wasPlaying = useRef(false);
  useEffect(() => {
    if (wasPlaying.current && playing < 0 && memoOn && hideWhileReciting) setRevealed(ALL);
    wasPlaying.current = playing >= 0;
  }, [playing, memoOn, hideWhileReciting]);
  const shown = recitedHidden ? 0 : revealed;
  const isHidden = (i: number) => memoOn && wordHidden(style, i, shown);
  const anyHidden = memoOn && (style === "blur" ? shown < words.length : words.some((_, i) => wordHidden(style, i, shown)));
  const blurred = memoOn && style === "blur" && anyHidden;
  const revealNextWord = () => {
    const next = words.findIndex((_, i) => wordHidden(style === "blur" ? "all" : style, i, shown));
    setRevealed(next < 0 ? ALL : next + 1);
  };

  // Press and hold reveals one more word; a tap reveals the whole ayah.
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; fired: boolean } | null>(null);
  const holdHandlers = anyHidden
    ? {
        onPointerDown: () => {
          const h = { fired: false, timer: setTimeout(() => ((h.fired = true), revealNextWord()), 450) };
          hold.current = h;
        },
        onPointerUp: () => clearTimeout(hold.current?.timer),
        onPointerLeave: () => clearTimeout(hold.current?.timer),
        onClick: () => {
          if (hold.current?.fired) return;
          if (!recitedHidden) setRevealed(ALL);
        },
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      }
    : {};

  // With word timing, the words already recited take the accent colour.
  const wordTone = (pos: number) => (playing > 0 && pos <= playing ? "text-recite-text" : "");

  // Tajweed text arrives as HTML with one <span data-w> per word. Where its word split differs from the reader's
  // (2 ayahs write two words as one), the numbers are dropped: no taps there rather than the wrong word's meaning.
  // One object per HTML string: React 19 rewrites innerHTML whenever this object changes, which would replace the
  // word spans (and drop their marks) on every render.
  const tajweed = useMemo(() => {
    if (!tajweedHtml) return null;
    return { __html: (tajweedHtml.match(/data-w=/g)?.length ?? 0) === words.length ? tajweedHtml : tajweedHtml.replace(/ data-w="\d+"/g, "") };
  }, [tajweedHtml, words.length]);
  const tajweedRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    tajweedRef.current?.querySelectorAll<HTMLElement>("[data-w]").forEach((el) => el.classList.toggle("text-recite-text", playing > 0 && Number(el.dataset.w) <= playing));
  }, [playing, tajweed, memoOn]);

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
        {bookmarked && (
          <button
            type="button"
            onClick={stop(() => {
              toggleBookmark(verse.verse_key);
              toast(t("reader.unbookmarked"), { action: { label: t("common.undo"), run: () => toggleBookmark(verse.verse_key) } });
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
          <button type="button" onClick={stop(revealNextWord)} aria-label={t("memo.revealWord")} title={t("memo.revealWord")} className={iconBtn}>
            <WholeWord size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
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

  const state = playing >= 0 ? "ayah-playing" : selected ? "ayah-selected" : "";
  return (
    <article
      data-key={verse.verse_key}
      id={`ayah-${verse.verse_number}`}
      className={`ayah group/ayah relative -mx-3 border-b border-border px-3 pt-3 pb-6 ${state} ${flash ? "ayah-flash" : ""}`}
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 180px" }}
      aria-current={playing >= 0 ? "true" : undefined}
    >
      {topRow}
      <div
        className={`quran-text text-text ${anyHidden ? "cursor-pointer select-none" : ""} ${blurred ? "blur-md" : ""}`}
        style={{ fontFamily, fontSize, lineHeight: LINE_HEIGHT[lineSpacing] }}
        lang="ar"
        dir="rtl"
        title={anyHidden ? t("reader.reveal") : undefined}
        {...holdHandlers}
      >
        {wordByWord ? (
          <div className="flex flex-wrap items-start gap-x-3 gap-y-4">
            {words.map((w, i) => (
              <span key={w.position} data-w={w.position} className="inline-flex flex-col items-center">
                <span className={wordTone(w.position)}>
                  <MemoWord text={w.text_uthmani} hidden={isHidden(i)} style={style} />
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
            {verse.sajdah_number && (
              <span className="ms-2 inline-flex h-[22px] items-center rounded-[var(--r-sm)] bg-accent-tint px-2 align-middle font-ui text-[13px] font-medium text-accent">{t("reader.sajda")}</span>
            )}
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
            {verse.sajdah_number && (
              <span className="ms-2 inline-flex h-[22px] items-center rounded-[var(--r-sm)] bg-accent-tint px-2 align-middle font-ui text-[13px] font-medium text-accent">{t("reader.sajda")}</span>
            )}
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
          onClick={stop(() => useReaderUi.getState().set({ noteKey: verse.verse_key }))}
          className="mt-3 block w-full rounded-[var(--r-md)] bg-accent-tint px-3 py-2 text-start font-ui"
          aria-label={t("reader.editNote")}
          dir="auto"
        >
          <span className="line-clamp-2 text-[15px] text-text">{note.text}</span>
        </button>
      )}

      {/* Self-grading once the ayah is revealed: Missed tomorrow, Hard in 3 days, Got it in 7 (then doubling). */}
      {memoOn && selfCheck && !anyHidden && (
        <div className="mt-3 flex flex-wrap gap-2 font-ui" role="group" aria-label={t("memo.gradeLabel")}>
          {(["missed", "hard", "good"] as const).map((g) => (
            <Button
              key={g}
              size="sm"
              variant={lastGrade === g ? "tonal" : "secondary"}
              aria-pressed={lastGrade === g}
              onClick={(e) => {
                e.stopPropagation();
                grade(verse.verse_key, g);
              }}
            >
              {t(`memo.grade_${g}`)}
            </Button>
          ))}
        </div>
      )}
    </article>
  );
});
