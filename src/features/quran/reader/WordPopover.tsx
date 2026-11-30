import * as Popover from "@radix-ui/react-popover";
import { useTranslation } from "react-i18next";
import type { Verse } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { useAyahActions, type AyahRef } from "./AyahActions";

export interface WordTarget {
  verse: Verse;
  wordPos: number | null;
  rect: DOMRect;
}

function Actions({ a, onDone }: { a: AyahRef; onDone: () => void }) {
  const actions = useAyahActions(a);
  return (
    <ul className="mt-3 border-t border-rule pt-2">
      {actions.map((x) => (
        <li key={x.id}>
          <button
            type="button"
            onClick={() => {
              onDone();
              void x.run();
            }}
            className={`flex w-full items-center gap-3 py-1.5 text-start text-[14px] hover:text-accent ${x.active ? "text-accent" : ""}`}
          >
            <x.icon size={16} strokeWidth={1.6} aria-hidden="true" />
            {x.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Tap a word: its meaning (word-by-word data) and, in mushaf mode, the ayah's action menu. */
export function WordPopover({
  target,
  onClose,
  surah,
  surahName,
  withActions,
}: {
  target: WordTarget | null;
  onClose: () => void;
  surah: number;
  surahName: string;
  withActions: boolean;
}) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const word = target?.wordPos ? target.verse.words.find((w) => w.position === target.wordPos) : null;
  const virtualRef = { current: { getBoundingClientRect: () => target?.rect ?? new DOMRect() } };

  return (
    <Popover.Root open={!!target} onOpenChange={(o) => !o && onClose()}>
      <Popover.Anchor virtualRef={virtualRef} />
      <Popover.Portal>
        <Popover.Content sideOffset={6} collisionPadding={12} className="surface z-50 w-64 p-4">
          {word && (
            <div>
              <p className="quran-text text-center text-[28px] leading-[1.8]" lang="ar" dir="rtl">
                {word.text_uthmani}
              </p>
              {word.transliteration?.text && (
                <p className="text-center text-[13px] italic text-muted" dir="ltr">
                  {word.transliteration.text}
                </p>
              )}
              {word.translation?.text ? (
                <p className="mt-1 text-center text-[15px]" dir="ltr">
                  {word.translation.text}
                </p>
              ) : (
                <p className="mt-1 text-center text-[13px] text-muted">{navigator.onLine ? t("reader.loadingMeaning") : t("reader.meaningOffline")}</p>
              )}
            </div>
          )}
          {target && (
            <p className={`text-[13px] text-muted ${word ? "mt-3 text-center" : ""}`}>
              {surahName} · {t("reader.ayahN", { n: n(target.verse.verse_number) })}
            </p>
          )}
          {target && withActions && (
            <Actions
              onDone={onClose}
              a={{
                surah,
                ayah: target.verse.verse_number,
                key: target.verse.verse_key,
                text: target.verse.text_uthmani,
                surahName,
              }}
            />
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
