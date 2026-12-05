import * as Tooltip from "@radix-ui/react-tooltip";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

/** Tooltips only where there is real hover; on touch they pop open on tap and swallow the first Escape. */
const canHover = typeof window !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches;

/** Every icon-only action: a real <button>, an aria-label and (on hover devices) a tooltip. No container styling. */
export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, children, className = "", ...rest },
  ref,
) {
  const button = (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-ink/[.06] hover:text-ink disabled:opacity-40 pointer-coarse:h-11 pointer-coarse:w-11 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
  if (!canHover) return button;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{button}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={4} className="surface z-[60] rounded-[8px] px-2 py-1 text-[13px] text-ink" style={{ boxShadow: "none" }}>
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
});

export const ICON = { size: 20, strokeWidth: 1.6 } as const;
