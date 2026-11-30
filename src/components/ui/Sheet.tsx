import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { IconButton, ICON } from "./IconButton";
import { keepOpenWhileClearing } from "./SearchField";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  /** "side": drawer at the inline end on desktop, bottom sheet on mobile. "center": dialog. */
  variant?: "side" | "center" | "bottom";
  headerExtra?: ReactNode;
  widthClass?: string;
}

const VARIANT = {
  side: "fixed inset-x-0 bottom-0 max-h-[88vh] rounded-b-none md:inset-y-0 md:bottom-auto md:start-auto md:end-0 md:h-full md:max-h-none md:w-[480px] md:rounded-none md:rounded-s-[4px]",
  bottom: "fixed inset-x-0 bottom-0 max-h-[88vh] rounded-b-none mx-auto md:max-w-[640px]",
  center: "fixed inset-x-4 top-[8vh] mx-auto max-h-[84vh] md:max-w-[560px]",
};

export function Sheet({ open, onOpenChange, title, children, variant = "side", headerExtra, widthClass }: Props) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/20" />
        <Dialog.Content
          aria-describedby={undefined}
          tabIndex={-1}
          onEscapeKeyDown={keepOpenWhileClearing}
          // Focus a marked field, else the sheet itself — never the close button (its tooltip would pop open).
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            const el = e.currentTarget as HTMLElement;
            (el.querySelector<HTMLElement>("[data-autofocus]") ?? el).focus();
          }}
          className={`surface z-50 flex flex-col outline-none ${VARIANT[variant]} ${widthClass ?? ""}`}
        >
          <div className="flex items-center justify-between gap-4 border-b border-rule px-6 py-3">
            <Dialog.Title className="font-display text-[22px] font-bold">{title}</Dialog.Title>
            <div className="-me-2 flex items-center">
              {headerExtra}
              <Dialog.Close asChild>
                <IconButton label={t("nav.close")}>
                  <X {...ICON} />
                </IconButton>
              </Dialog.Close>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
