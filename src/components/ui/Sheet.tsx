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

let sheetSeq = 0;

/** While open on a phone, push a same-URL history entry; Back pops it and closes the sheet. */
export function useBackCloses(open: boolean, enabled: boolean, close: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open || !enabled) return;
    const id = ++sheetSeq;
    history.pushState({ ...history.state, sheet: id }, "");
    let popped = false;
    const onPop = () => {
      popped = true;
      closeRef.current();
    };
    addEventListener("popstate", onPop);
    return () => {
      removeEventListener("popstate", onPop);
      // Closed from the UI: drop our entry — unless a link inside the sheet already navigated on top of it.
      if (!popped && (history.state as { sheet?: number } | null)?.sheet === id) history.back();
    };
  }, [open, enabled]);
}

const DESKTOP = {
  side: "md:inset-y-0 md:bottom-auto md:start-auto md:end-0 md:h-full md:max-h-none md:w-[440px] md:rounded-none md:border-y-0 md:border-e-0",
  bottom: "md:mx-auto md:max-w-[640px]",
  center: "md:inset-x-4 md:top-[8vh] md:bottom-auto md:mx-auto md:max-h-[84vh] md:max-w-[560px] md:rounded-[24px]",
};

export function Sheet({ open, onOpenChange, title, children, variant = "side", headerExtra, footer, widthClass, modal = true, backCloses = true }: Props) {
  const { t } = useTranslation();
  const phone = useMediaQuery("(max-width: 767px)");
  useBackCloses(open, phone && backCloses, () => onOpenChange(false));
  const panel = useRef<HTMLDivElement>(null);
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
        {blocking && <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--backdrop)]" />}
        <Dialog.Content
          ref={panel}
          aria-describedby={undefined}
          aria-modal={blocking ? true : undefined}
          tabIndex={-1}
          onEscapeKeyDown={keepOpenWhileClearing}
          onInteractOutside={(e) => !blocking && e.preventDefault()}
          // Focus a marked field, else the sheet itself — never the close button (its tooltip would pop open).
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            const el = e.currentTarget as HTMLElement;
            (el.querySelector<HTMLElement>("[data-autofocus]") ?? el).focus();
          }}
          className={`surface fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-[24px] rounded-b-none outline-none ${DESKTOP[variant]} ${
            // A non-blocking side panel (tafsir split view) opens below the header, which stays as on every page.
            !blocking ? "md:top-[var(--header-h,0px)]! md:h-[calc(100dvh-var(--header-h,0px))]!" : ""
          } ${widthClass ?? ""}`}
        >
          <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className="shrink-0 touch-none border-b border-rule md:touch-auto">
            {phone && <span className="mx-auto mt-2 block h-1 w-10 rounded-full bg-rule" aria-hidden="true" />}
            <div className="flex items-center justify-between gap-4 px-5 py-2 md:px-6 md:py-3">
              <Dialog.Title className="min-w-0 truncate font-display text-[21px] font-bold md:text-[22px]">{title}</Dialog.Title>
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
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:px-6 md:pt-5">{children}</div>
          {footer && <div className="shrink-0 border-t border-rule px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-6">{footer}</div>}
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
  onConfirm,
  danger,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  confirmLabel: ReactNode;
  onConfirm: () => void;
  danger?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} variant="center" title={title}>
      <div className="leading-[1.8]">{children}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          {t("common.cancel")}
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}
