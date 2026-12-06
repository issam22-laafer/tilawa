import { memo, useEffect, useRef, useState, Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Bookmark, Check, MoreHorizontal, RotateCcw, WholeWord } from "lucide-react";
import type { Verse } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { useLibrary } from "@/features/library/store";
import { useSettings } from "@/features/settings/store";
import { Chip } from "@/components/ui/Chip";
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
}: Props) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const playing = usePlayingWord(surah, verse.verse_number);
  // The ayah open in the tafsir drawer or the action sheet: neutral "selected" surface.
  const selected = useReaderUi((u) => u.tafsirKey === verse.verse_key || u.sheet?.key === verse.verse_key);
  const bookmarked = useLibrary((s) => s.bookmarks.some((b) => b.key === verse.verse_key));
  const hasNote = useLibrary((s) => !!s.notes[verse.verse_key]);
  const review = useLibrary((s) => s.review[verse.verse_key]?.state);
  const setReview = useLibrary((s) => s.setReview);
  const style = useSettings((s) => s.memoStyle);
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

  // Recitation is gold: with word timing, the words already recited take the gold text colour.
  const wordTone = (pos: number) => (playing > 0 && pos <= playing ? "text-recite-text" : "");

  // Tapping the ayah-number marker opens the ayah's actions too, but only "⋯" is exposed to keyboards
  // and screen readers, so each ayah has one accessible control (the number stays readable as text).
  const marker = (
    <span
      data-marker={verse.verse_key}
      onClick={(e) => {
        e.stopPropagation();
        openAyahSheet(verse.verse_key, e.currentTarget);
      }}
      className="cursor-pointer whitespace-nowrap rounded-[6px] text-ornament hover:bg-surface-2"
    >
      ﴿{ayahNumber(verse.verse_number)}﴾
    </span>
  );

  const tail = (
    <span className="absolute top-5 end-0 flex flex-col items-center gap-0.5 font-ui">
      {/* Saved: a terracotta marker, never the recitation gold or the selected surface. */}
      {bookmarked && <Bookmark size={16} strokeWidth={1.6} fill="currentColor" className="text-library" aria-label={t("reader.bookmarked")} />}
      {hasNote && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            useReaderUi.getState().set({ noteKey: verse.verse_key });
          }}
          aria-label={t("reader.editNote")}
          title={t("reader.editNote")}
          className="inline-flex h-8 w-8 items-center justify-center pointer-coarse:h-10 pointer-coarse:w-10"
        >
          <span className="h-2 w-2 rounded-full bg-library" />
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
        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted hover:bg-ink/[.06] hover:text-ink focus-visible:opacity-100 pointer-coarse:h-10 pointer-coarse:w-10 hoverable:opacity-0 hoverable:group-hover/ayah:opacity-100"
      >
        <MoreHorizontal size={18} strokeWidth={1.6} aria-hidden="true" />
      </button>
      {anyHidden && !recitedHidden && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            revealNextWord();
          }}
          aria-label={t("memo.revealWord")}
          title={t("memo.revealWord")}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted hover:bg-ink/[.06] hover:text-ink pointer-coarse:h-10 pointer-coarse:w-10"
        >
          <WholeWord size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
      )}
    </span>
  );

  const state = playing >= 0 ? "ayah-playing" : selected ? "ayah-selected" : "";
  return (
    <article
      data-key={verse.verse_key}
      id={`ayah-${verse.verse_number}`}
      className={`ayah group/ayah relative -mx-3 rounded-[6px] border-b border-rule ps-3 pe-12 py-5 ${state} ${flash ? "ayah-flash" : ""}`}
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 180px" }}
      aria-current={playing >= 0 ? "true" : undefined}
    >
      <div
        className={`quran-text text-ink ${anyHidden ? "cursor-pointer select-none" : ""} ${blurred ? "blur-md" : ""}`}
        style={{ fontFamily, fontSize, lineHeight: 2.1 }}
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
                <span className={`font-ui text-[12px] leading-snug text-muted ${isHidden(i) ? "invisible" : ""}`} dir="ltr">
                  {w.translation?.text}
                </span>
              </span>
            ))}
            <span className="self-start">{marker}</span>
          </div>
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
            {verse.sajdah_number && <span className="ms-2 align-middle font-ui text-[13px] text-accent">{t("reader.sajda")}</span>}
          </p>
        )}
      </div>

      {tail}
      {translations.map(
        (tr, i) =>
          tr.text && (
            <p key={i} className={`mt-2 text-[16px] leading-[1.7] text-muted ${anyHidden ? "blur-sm" : ""}`} dir={tr.rtl ? "rtl" : "ltr"}>
              {tr.text}
              {translations.length > 1 && <span className="ms-2 text-[13px] text-faint">— {tr.name}</span>}
            </p>
          ),
      )}

      {/* Self-check once the ayah is revealed: saved per ayah; "needs review" feeds the Library list. */}
      {memoOn && selfCheck && !anyHidden && (
        <div className="mt-3 flex flex-wrap gap-2 font-ui" data-section="library">
          <Chip size="sm" selected={review === "ok"} onClick={() => setReview(verse.verse_key, review === "ok" ? null : "ok")}>
            <Check size={15} strokeWidth={1.75} aria-hidden="true" />
            {t("memo.ok")}
          </Chip>
          <Chip size="sm" selected={review === "review"} onClick={() => setReview(verse.verse_key, review === "review" ? null : "review")}>
            <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
            {t("memo.review")}
          </Chip>
        </div>
      )}
    </article>
  );
});
