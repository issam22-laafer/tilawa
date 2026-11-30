import * as Popover from "@radix-ui/react-popover";
import * as Dialog from "@radix-ui/react-dialog";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import type { Verse } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useAyahActions, type AyahRef } from "./AyahActions";

export interface WordTarget {
  verse: Verse;
  wordPos: number | null;
  rect: DOMRect;
}

/** Phones and short (landscape) screens get a bottom sheet; larger screens a small anchored card. */
const SHEET_QUERY = "(max-width: 639px), (max-height: 520px)";

function Actions({ a, onDone, sheet }: { a: AyahRef; onDone: () => void; sheet: boolean }) {
  const actions = useAyahActions(a);
  return (
    <ul className={`border-t border-rule ${sheet ? "mt-4 grid pt-1 min-[480px]:grid-cols-2 min-[480px]:gap-x-6" : "mt-3 pt-2"}`}>
      {actions.map((x) => (
        <li key={x.id}>
          <button
            type="button"
            onClick={() => {
              onDone();
              void x.run();
            }}
            className={`flex w-full items-center gap-3 text-start hover:text-accent ${sheet ? "min-h-11 border-b border-rule py-2 text-[16px]" : "py-1.5 text-[14px]"} ${x.active ? "text-accent" : ""}`}
          >
            <x.icon size={sheet ? 20 : 16} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
            {x.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Body({
  target,
  surah,
  surahName,
  withActions,
  onClose,
  sheet,
}: {
  target: WordTarget;
  surah: number;
  surahName: string;
  withActions: boolean;
  onClose: () => void;
  sheet: boolean;
}) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const word = target.wordPos ? target.verse.words.find((w) => w.position === target.wordPos) : null;

  return (
    <>
      {word && (
        <div className={sheet ? "flex flex-wrap items-baseline justify-center gap-x-5 gap-y-1 text-center" : ""}>
          <p className={`quran-text text-center leading-[1.8] ${sheet ? "text-[34px]" : "text-[28px]"}`} lang="ar" dir="rtl">
            {word.text_uthmani}
          </p>
          <div className={sheet ? "min-w-0" : ""}>
            {word.transliteration?.text && (
              <p className="text-center text-[13px] italic text-muted" dir="ltr">
                {word.transliteration.text}
              </p>
            )}
            {word.translation?.text ? (
              <p className={`mt-1 text-center ${sheet ? "text-[17px]" : "text-[15px]"}`} dir="ltr">
                {word.translation.text}
              </p>
            ) : (
              <p className="mt-1 text-center text-[13px] text-muted">{navigator.onLine ? t("reader.loadingMeaning") : t("reader.meaningOffline")}</p>
            )}
          </div>
        </div>
      )}
      <p className={`text-[13px] text-muted ${word ? "mt-3 text-center" : sheet ? "text-center" : ""}`}>
        {surahName} · {t("reader.ayahN", { n: n(target.verse.verse_number) })}
      </p>
      {withActions && (
        <Actions
          sheet={sheet}
          onDone={onClose}
          a={{ surah, ayah: target.verse.verse_number, key: target.verse.verse_key, text: target.verse.text_uthmani, surahName }}
        />
      )}
    </>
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
  const sheet = useMediaQuery(SHEET_QUERY);
  const virtualRef = { current: { getBoundingClientRect: () => target?.rect ?? new DOMRect() } };

  if (sheet)
    return (
      <Dialog.Root open={!!target} onOpenChange={(o) => !o && onClose()}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/20" />
          <Dialog.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement).focus();
            }}
            tabIndex={-1}
            className="surface fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[85dvh] w-full max-w-[640px] flex-col rounded-b-none outline-none"
          >
            <div className="flex items-center justify-between px-5 pt-2">
              {/* quiet grab line: a sheet, not a card */}
              <span className="mx-auto mt-1 h-1 w-10 rounded-full bg-rule" aria-hidden="true" />
              <Dialog.Close asChild>
                <IconButton label={t("nav.close")} className="absolute end-2 top-1">
                  <X {...ICON} />
                </IconButton>
              </Dialog.Close>
            </div>
            <Dialog.Title className="sr-only">{surahName}</Dialog.Title>
            <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {target && <Body target={target} surah={surah} surahName={surahName} withActions={withActions} onClose={onClose} sheet />}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    );

  return (
    <Popover.Root open={!!target} onOpenChange={(o) => !o && onClose()}>
      <Popover.Anchor virtualRef={virtualRef} />
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          collisionPadding={12}
          className="surface z-50 max-h-[var(--radix-popover-content-available-height)] w-64 overflow-y-auto overscroll-contain p-4"
        >
          {target && <Body target={target} surah={surah} surahName={surahName} withActions={withActions} onClose={onClose} sheet={false} />}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
