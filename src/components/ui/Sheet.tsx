import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { IconButton, ICON } from "./IconButton";
import { Button } from "./Button";
import { keepOpenWhileClearing } from "./SearchField";
import { useMediaQuery } from "@/lib/useMediaQuery";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  /**
   * Desktop placement: "side" = drawer on the inline end, "center" = dialog, "bottom" = panel.
   * On phones (<768px) every variant is a bottom sheet with a drag handle (swipe down to close).
   * Which to use: "center" for dialogs, pickers and confirmations (city, reciter, translations, notes, install);
   * "side" for settings and display panels (reader settings, memorization, hadith/adhkar display, tafsir).
   */
  variant?: "side" | "center" | "bottom";
  headerExtra?: ReactNode;
  footer?: ReactNode;
  widthClass?: string;
  /** Non-blocking (no backdrop, page stays usable) — desktop split views. */
  modal?: boolean;
  /** Phones: the sheet owns a history entry, so the Back button closes it first. Off for sheets already in the URL. */
  backCloses?: boolean;
}

/** Grows across reloads too (entries from before a reload keep their ids), so a later sheet always has a higher id. */
let sheetSeq = Date.now();

/** While open on a phone, push a same-URL history entry; Back pops it and closes the sheet. */
export function useBackCloses(open: boolean, enabled: boolean, close: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;
  // A history.back() scheduled by the last cleanup; an immediate re-run (StrictMode remount of a sheet that mounts
  // already open, e.g. the lazy city picker) cancels it and keeps its entry, instead of being closed by its popstate.
  const pending = useRef<{ id: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  useEffect(() => {
    if (!open || !enabled) return;
    let id: number;
    if (pending.current) {
      clearTimeout(pending.current.timer);
      id = pending.current.id;
      pending.current = null;
    } else {
      id = ++sheetSeq;
      history.pushState({ ...history.state, sheet: id }, "");
    }
    let popped = false;
    const onPop = () => {
      // A sheet opened on top of this one (the reciter picker over the player) dropping its own entry lands back
      // on ours: that Back belongs to the other sheet, so stay open. Only leaving our entry closes this one.
      const at = (history.state as { sheet?: number } | null)?.sheet;
      if (at != null && at >= id) return;
      popped = true;
      closeRef.current();
    };
    addEventListener("popstate", onPop);
    return () => {
      removeEventListener("popstate", onPop);
      if (popped) return;
      // Closed from the UI: drop our entry — unless something sits on top of it (a link inside the sheet navigated,
      // or another sheet is open over this one). Either way keep the id for an immediate re-run: an effect re-run
      // while still open (StrictMode, a sibling overlay suspending) must not push a second entry, which left a dead
      // Back press and stopped the sheet on top from dropping its own.
      const ours = () => (history.state as { sheet?: number } | null)?.sheet === id;
      const timer = setTimeout(() => {
        pending.current = null;
        if (ours()) history.back();
      }, 0);
      pending.current = { id, timer };
    };
  }, [open, enabled]);
}

/**
 * Run something once the overlay being closed has given back its history entry (phones): a choice that moves to another
 * page, or closes a second sheet, would otherwise leave that entry behind as a Back that does nothing.
 */
export function afterClose(run: () => void) {
  // Nothing to give back (computers): the choice is acted on at once.
  if ((history.state as { sheet?: number } | null)?.sheet == null) {
    const soon = setTimeout(run, 0);
    return () => clearTimeout(soon);
  }
  const done = () => {
    clearTimeout(late);
    removeEventListener("popstate", done);
    run();
  };
  // A slow phone can take longer than that to go back: waits on while a sheet's entry is still there.
  let late = setTimeout(() => ((history.state as { sheet?: number } | null)?.sheet == null ? done() : (late = setTimeout(done, 600))), 250);
  addEventListener("popstate", done);
  return () => {
    clearTimeout(late);
    removeEventListener("popstate", done);
  };
}

/** Closed: the focus goes back to what opened it (a menu's item is gone by then: to the menu's button), so a screen reader goes on from there. */
function useFocusBack() {
  const from = useRef<HTMLElement | null>(null);
  return {
    remember: () => {
      const el = document.activeElement as HTMLElement | null;
      const menu = el?.closest("[role=menu]")?.getAttribute("aria-labelledby");
      from.current = menu ? document.getElementById(menu) : el;
    },
    onCloseAutoFocus: (e: Event) => {
      e.preventDefault();
      const el = from.current;
      const now = document.activeElement;
      if (el?.isConnected && el !== document.body && (!now || now === document.body || (e.currentTarget as HTMLElement).contains(now))) el.focus({ preventScroll: true });
    },
  };
}

const DESKTOP = {
  side: "md:inset-y-0 md:bottom-auto md:start-auto md:end-0 md:h-full md:max-h-none md:w-[400px] md:rounded-none md:border-y-0 md:border-e-0",
  bottom: "md:mx-auto md:max-w-[640px]",
  center: "md:inset-x-4 md:top-[10vh] md:bottom-auto md:mx-auto md:max-h-[80vh] md:max-w-[560px] md:rounded-[var(--r-xl)]",
};

export function Sheet({ open, onOpenChange, title, children, variant = "side", headerExtra, footer, widthClass, modal = true, backCloses = true }: Props) {
  const { t } = useTranslation();
  const phone = useMediaQuery("(max-width: 767px)");
  useBackCloses(open, phone && backCloses, () => onOpenChange(false));
  const panel = useRef<HTMLDivElement>(null);
  const focus = useFocusBack();
  const drag = useRef<{ y: number; dy: number } | null>(null);

  // Swipe down on the handle/header to close (phones).
  const onDown = (e: PointerEvent) => {
    if (!phone || (e.target as HTMLElement).closest("button")) return;
    drag.current = { y: e.clientY, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!drag.current || !panel.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    panel.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const onUp = () => {
    if (!drag.current || !panel.current) return;
    const close = drag.current.dy > 90;
    panel.current.style.transform = "";
    drag.current = null;
    if (close) onOpenChange(false);
  };

  const blocking = modal || phone;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={blocking}>
      <Dialog.Portal>
        {blocking && <Dialog.Overlay className="sheet-backdrop fixed inset-0 z-50 bg-[var(--backdrop)]" />}
        <Dialog.Content
          ref={panel}
          aria-describedby={undefined}
          aria-modal={blocking ? true : undefined}
          tabIndex={-1}
          onEscapeKeyDown={keepOpenWhileClearing}
          // A notice over the sheet is closed by itself: a tap on it is not a tap outside (by then the notice may be off the page, so its own box is looked for).
          onInteractOutside={(e) => (!blocking || (e.target as Element).closest(".toast-in")) && e.preventDefault()}
          // Focus a marked field, else the sheet itself — never the close button (its tooltip would pop open).
          onCloseAutoFocus={focus.onCloseAutoFocus}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            focus.remember();
            const el = e.currentTarget as HTMLElement;
            // Phones: not a search field, whose keyboard would cover the list it filters.
            (el.querySelector<HTMLElement>(phone ? "[data-autofocus]:not([type=search])" : "[data-autofocus]") ?? el).focus();
          }}
          className={`sheet-panel fixed inset-x-0 bottom-[var(--kb,0px)] z-50 flex max-h-[calc(90dvh-var(--kb,0px))] flex-col overscroll-contain rounded-t-[var(--r-xl)] rounded-b-none border border-border bg-surface shadow-2 outline-none ${DESKTOP[variant]} ${
            // A non-blocking side panel (tafsir split view) opens below the header, which stays as on every page.
            !blocking ? "md:top-[var(--header-h,0px)]! md:h-[calc(100dvh-var(--header-h,0px))]!" : ""
          } ${widthClass ?? ""}`}
        >
          <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className="shrink-0 touch-none md:touch-auto">
            {phone && <span className="mx-auto mt-2 block h-1 w-9 rounded-full bg-surface-3" aria-hidden="true" />}
            <div className="flex items-center justify-between gap-4 px-4 py-2 md:px-6 md:py-3">
              <Dialog.Title className="min-w-0 line-clamp-2 leading-snug text-[length:var(--fs-heading)] font-semibold text-text">{title}</Dialog.Title>
              <div className="-me-2 flex shrink-0 items-center">
                {headerExtra}
                <Dialog.Close asChild>
                  <IconButton label={t("nav.close")}>
                    <X {...ICON} />
                  </IconButton>
                </Dialog.Close>
              </div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:px-6 md:pt-3">{children}</div>
          {footer && <div className="shrink-0 border-t border-border px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-6">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The one confirmation dialog: message, then Cancel and the action on the end side. */
export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  danger,
  form,
  disabled,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  confirmLabel: ReactNode;
  /** When "Cancel" would read as the action itself. */
  cancelLabel?: ReactNode;
  onConfirm: () => void;
  danger?: boolean;
  /** It asks for something to be filled in: Enter confirms. */
  form?: boolean;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} variant="center" title={title}>
      {form ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!disabled) onConfirm();
          }}
        >
          {children}
          {/* Enter confirms with several fields too. */}
          <button type="submit" hidden />
        </form>
      ) : (
        <div className="leading-[1.7] text-text-2">{children}</div>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" data-autofocus={form ? undefined : true} onClick={() => onOpenChange(false)}>
          {cancelLabel ?? t("common.cancel")}
        </Button>
        <Button variant={danger ? "danger-fill" : "primary"} disabled={disabled} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}
