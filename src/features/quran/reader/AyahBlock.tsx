import { memo, useState, Fragment } from "react";
import { useTranslation } from "react-i18next";
import type { Verse } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { useNumber } from "@/lib/format";
import { AyahActions, AyahActionsPlaceholder } from "./AyahActions";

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
  surahName,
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
  const [revealed, setRevealed] = useState(false);
  const [actions, setActions] = useState<null | "hover" | "menu" | "focus">(null);
  const words = verse.words.filter((w) => w.char_type_name === "word");
  const hidden = hideText && !revealed;

  // Current ayah reads in accent; with word timing, words already recited are accent and the rest ink.
  const wordTone = (pos: number) => {
    if (flash) return "text-accent";
    if (playing < 0) return "";
    if (playing === 0) return "text-accent";
    return pos <= playing ? "text-accent" : "";
  };

  const marker = (
    <span className="text-accent" aria-label={t("reader.ayahN", { n: n(verse.verse_number) })}>
      ﴿{n(verse.verse_number)}﴾
    </span>
  );

  return (
    <article
      data-key={verse.verse_key}
      id={`ayah-${verse.verse_number}`}
      className="group scroll-mt-28 border-b border-rule py-8"
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 220px" }}
      aria-current={playing >= 0 ? "true" : undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && !actions && setActions("hover")}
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
              <span key={w.position} data-w={w.position} className="inline-flex cursor-pointer flex-col items-center">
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
                <span data-w={w.position} className={`cursor-pointer ${wordTone(w.position)}`}>
                  {w.text_uthmani}
                </span>
                {i < words.length - 1 ? " " : " "}
              </Fragment>
            ))}
            {marker}
            {verse.sajdah_number && (
              <span className="ms-3 align-middle font-ui text-[13px] text-accent">{t("reader.sajda")}</span>
            )}
          </p>
        )}
      </div>

      {translations.map(
        (tr, i) =>
          tr.text && (
            <p
              key={i}
              className={`mt-3 text-[16px] leading-[1.7] text-muted ${hidden ? "blur-sm" : ""}`}
              dir={tr.rtl ? "rtl" : "ltr"}
            >
              {tr.text}
              {translations.length > 1 && <span className="ms-2 text-[12px] text-faint">— {tr.name}</span>}
            </p>
          ),
      )}

      {actions ? (
        <AyahActions
          initial={actions === "hover" ? null : actions}
          ayah={{
            surah,
            ayah: verse.verse_number,
            key: verse.verse_key,
            text: verse.text_uthmani,
            surahName,
          }}
        />
      ) : (
        <AyahActionsPlaceholder onActivate={setActions} />
      )}
    </article>
  );
});
