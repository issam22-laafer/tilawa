import * as Popover from "@radix-ui/react-popover";
import { useTranslation } from "react-i18next";
import type { Verse } from "@/lib/api/quran";
import { Sheet } from "@/components/ui/Sheet";
import { useNumber } from "@/lib/format";
import { useMediaQuery } from "@/lib/useMediaQuery";

export interface WordTarget {
  verse: Verse;
  wordPos: number | null;
  rect: DOMRect;
}

/** Word meaning (word-by-word data). Ayah actions live on the ayah marker / "⋯", not here. */
function Body({ target, surahName }: { target: WordTarget; surahName: string }) {
  const { t, i18n } = useTranslation();
  const { n } = useNumber();
  const word = target.wordPos ? target.verse.words.find((w) => w.position === target.wordPos) : null;
  // quran.com glosses are English; say so when the interface isn't.
  const glossLabel = i18n.language !== "en" ? t("reader.meaningEnglish") : null;
  return (
    <div className="text-center">
      {word && (
        <>
          <p className="quran-text text-[34px] leading-[1.8]" lang="ar" dir="rtl">
            {word.text_uthmani}
          </p>
          {word.transliteration?.text && (
            <p className="text-[13px] italic text-muted" dir="ltr">
              {word.transliteration.text}
            </p>
          )}
          {word.translation?.text ? (
            <>
              {glossLabel && <p className="mt-2 text-[12px] text-faint">{glossLabel}</p>}
              <p className="text-[17px]" dir="ltr" lang="en">
                {word.translation.text}
              </p>
            </>
          ) : (
            <p className="mt-1 text-[13px] text-muted">{navigator.onLine ? t("reader.loadingMeaning") : t("reader.meaningOffline")}</p>
          )}
        </>
      )}
      <p className="mt-3 text-[13px] text-muted">
        {surahName} · {t("reader.ayahN", { n: n(target.verse.verse_number) })}
      </p>
    </div>
  );
}

export function WordPopover({ target, onClose, surahName }: { target: WordTarget | null; onClose: () => void; surahName: string }) {
  const { t } = useTranslation();
  const sheet = useMediaQuery("(max-width: 639px), (max-height: 520px)");
  const virtualRef = { current: { getBoundingClientRect: () => target?.rect ?? new DOMRect() } };

  if (sheet)
    return (
      <Sheet open={!!target} onOpenChange={(o) => !o && onClose()} variant="bottom" title={t("reader.wordMeaning")}>
        {target && <Body target={target} surahName={surahName} />}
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
          className="surface z-50 max-h-[var(--radix-popover-content-available-height)] w-64 overflow-y-auto rounded-[8px] p-4"
        >
          {target && <Body target={target} surahName={surahName} />}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
