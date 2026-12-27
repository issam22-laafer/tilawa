import { useEffect } from "react";
import * as Popover from "@radix-ui/react-popover";
import { useTranslation } from "react-i18next";
import { BookOpen, RotateCw } from "lucide-react";
import { useVerseWordMeanings, type Verse } from "@/lib/api/quran";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { useNumber } from "@/lib/format";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useOnline } from "@/lib/useOnline";
import { POPOVER } from "@/components/ui/menuStyle";
import { useReaderUi } from "./readerUi";

export interface WordTarget {
  verse: Verse;
  wordPos: number | null;
  /** The tapped word: the popover follows it while the page scrolls, and it is marked while open. */
  el: HTMLElement;
}

/**
 * Word meaning (quran.com word-by-word data, English only). The surah's list may still be loading when a word is
 * tapped, so the ayah's own words are fetched too (one small request). Then the ayah's tafsir, for an Arabic meaning.
 */
function Body({ target, surahName, onClose }: { target: WordTarget; surahName: string; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const { n } = useNumber();
  const online = useOnline();
  const word = target.wordPos ? target.verse.words.find((w) => w.position === target.wordPos) : null;
  const fromSurah = word?.translation?.text ? word : null;
  const quick = useVerseWordMeanings(target.verse.verse_key, !!word && !fromSurah);
  const fromAyah = target.wordPos ? quick.data?.[target.wordPos] : undefined;
  const gloss = fromSurah?.translation?.text ?? fromAyah?.translation ?? null;
  const translit = fromSurah?.transliteration?.text ?? fromAyah?.transliteration ?? null;
  // quran.com glosses are English; say so when the interface isn't.
  const glossLabel = i18n.language !== "en" ? t("reader.meaningEnglish") : null;

  const openTafsir = () => {
    onClose();
    useReaderUi.getState().set({ tafsirRequest: target.verse.verse_key });
  };

  return (
    <div className="text-center">
      {word && (
        <>
          <p className="quran-text text-[34px] leading-[1.8]" lang="ar" dir="rtl">
            {word.text_uthmani}
          </p>
          {translit && (
            <p className="text-[13px] italic text-muted" dir="ltr">
              {translit}
            </p>
          )}
          {gloss ? (
            <>
              {glossLabel && <p className="mt-2 text-[13px] text-faint">{glossLabel}</p>}
              <p className="text-[17px]" dir="ltr" lang="en">
                {gloss}
              </p>
            </>
          ) : !online ? (
            <p className="mt-1 text-[13px] text-muted">{t("reader.meaningOffline")}</p>
          ) : quick.isError ? (
            <div className="mt-1" role="alert">
              <p className="text-[13px] text-muted">{t("reader.meaningError")}</p>
              <Button variant="ghost" size="sm" className="mt-1" icon={<RotateCw size={15} strokeWidth={1.6} />} onClick={() => quick.refetch()}>
                {t("common.retry")}
              </Button>
            </div>
          ) : (
            <p className="mt-1 text-[13px] text-muted" role="status">
              {t("reader.loadingMeaning")}
            </p>
          )}
        </>
      )}
      <p className="mt-3 text-[13px] text-muted">
        {surahName} · {t("reader.ayahN", { n: n(target.verse.verse_number) })}
      </p>
      <Button variant="secondary" size="sm" className="mt-3" icon={<BookOpen size={16} strokeWidth={1.6} />} onClick={openTafsir}>
        {t("reader.ayahTafsir")}
      </Button>
    </div>
  );
}

export function WordPopover({ target, onClose, surahName }: { target: WordTarget | null; onClose: () => void; surahName: string }) {
  const { t } = useTranslation();
  const sheet = useMediaQuery("(max-width: 639px), (max-height: 520px)");
  const el = target?.el ?? null;
  // Live anchor: measured on every position update, so the popover stays on its word when the page scrolls.
  const virtualRef = { current: { getBoundingClientRect: () => el?.getBoundingClientRect() ?? new DOMRect() } };

  // Mark the word whose meaning is shown.
  useEffect(() => {
    if (!el) return;
    el.classList.add("word-active");
    return () => el.classList.remove("word-active");
  }, [el]);

  if (sheet)
    return (
      <Sheet open={!!target} onOpenChange={(o) => !o && onClose()} variant="bottom" title={t("reader.wordMeaning")}>
        {target && <Body target={target} surahName={surahName} onClose={onClose} />}
      </Sheet>
    );

  return (
    <Popover.Root open={!!target} onOpenChange={(o) => !o && onClose()}>
      <Popover.Anchor virtualRef={virtualRef} />
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          collisionPadding={12}
          aria-label={t("reader.wordMeaning")}
          // The meaning arrives after it opens: its room is kept, so it is placed where all of it fits.
          className={`${POPOVER} min-h-[264px] w-64`}
          // Keep focus on the text: the popover is a glance, and the next word stays one click away.
          onOpenAutoFocus={(e) => e.preventDefault()}
          // A click on another word switches to it (the text's own click handler) instead of only closing.
          onPointerDownOutside={(e) => {
            if ((e.target as HTMLElement | null)?.closest?.("[data-w]")) e.preventDefault();
          }}
          // The anchor scrolled out of view: nothing left to point at.
          hideWhenDetached
        >
          {target && <Body target={target} surahName={surahName} onClose={onClose} />}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
