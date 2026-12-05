import { memo, useState, Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Bookmark, MoreHorizontal } from "lucide-react";
import type { Verse } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { useLibrary } from "@/features/library/store";
import { useNumber, ayahNumber } from "@/lib/format";
import { openAyahSheet, useReaderUi } from "./readerUi";

interface Props {
  verse: Verse;
  surah: number;
  surahName: string;
  translations: { name: string; text: string | undefined; rtl: boolean }[];
  fontFamily: string;
  fontSize: number;
  wordByWord: boolean;
  hideText: boolean;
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
  fontSize,
  wordByWord,
  hideText,
  flash,
}: Props) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const playing = usePlayingWord(surah, verse.verse_number);
  // The ayah open in the tafsir drawer stays tinted in the text.
  const explained = useReaderUi((u) => u.tafsirKey === verse.verse_key);
  const bookmarked = useLibrary((s) => s.bookmarks.some((b) => b.key === verse.verse_key));
  const hasNote = useLibrary((s) => !!s.notes[verse.verse_key]);
  const [revealed, setRevealed] = useState(false);
  const words = verse.words.filter((w) => w.char_type_name === "word");
  const hidden = hideText && !revealed;
  const ayahLabel = t("reader.ayahActionsN", { n: n(verse.verse_number) });

  // Current ayah reads in accent; with word timing, words already recited are accent and the rest ink.
  const wordTone = (pos: number) => {
    if (playing < 0) return "";
    if (playing === 0) return "text-accent";
    return pos <= playing ? "text-accent" : "";
  };

  // Tapping the ayah-number marker opens the ayah's actions too, but only "⋯" is exposed to keyboards
  // and screen readers, so each ayah has one accessible control (the number stays readable as text).
  const marker = (
    <span
      data-marker={verse.verse_key}
      onClick={(e) => {
        e.stopPropagation();
        openAyahSheet(verse.verse_key, e.currentTarget);
      }}
      className="cursor-pointer whitespace-nowrap rounded-[6px] text-accent hover:bg-accent/10"
    >
      ﴿{ayahNumber(verse.verse_number)}﴾
    </span>
  );

  const tail = (
    <span className="absolute top-5 end-0 flex flex-col items-center gap-0.5 font-ui">
      {bookmarked && <Bookmark size={16} strokeWidth={1.6} fill="currentColor" className="text-accent" aria-label={t("reader.bookmarked")} />}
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
          <span className="h-2 w-2 rounded-full bg-accent" />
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
    </span>
  );

  return (
    <article
      data-key={verse.verse_key}
      id={`ayah-${verse.verse_number}`}
      className={`ayah group/ayah relative -mx-3 rounded-[6px] border-b border-rule ps-3 pe-12 py-5 ${playing >= 0 ? "ayah-playing" : explained ? "tint" : ""} ${flash ? "ayah-flash" : ""}`}
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 180px" }}
      aria-current={playing >= 0 ? "true" : undefined}
    >
      <div
        className={`quran-text text-ink ${hidden ? "cursor-pointer select-none blur-md" : ""}`}
        style={{ fontFamily, fontSize, lineHeight: 2.1 }}
        lang="ar"
        dir="rtl"
        onClick={hidden ? () => setRevealed(true) : undefined}
        title={hidden ? t("reader.reveal") : undefined}
      >
        {wordByWord ? (
          <div className="flex flex-wrap items-start gap-x-3 gap-y-4">
            {words.map((w) => (
              <span key={w.position} data-w={w.position} className="inline-flex flex-col items-center">
                <span className={wordTone(w.position)}>{w.text_uthmani}</span>
                <span className="font-ui text-[12px] leading-snug text-muted" dir="ltr">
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
                  {w.text_uthmani}
                </span>
                {i < words.length - 1 ? " " : " "}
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
            <p key={i} className={`mt-2 text-[16px] leading-[1.7] text-muted ${hidden ? "blur-sm" : ""}`} dir={tr.rtl ? "rtl" : "ltr"}>
              {tr.text}
              {translations.length > 1 && <span className="ms-2 text-[13px] text-faint">— {tr.name}</span>}
            </p>
          ),
      )}
    </article>
  );
});
