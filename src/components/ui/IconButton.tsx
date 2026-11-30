import * as Tooltip from "@radix-ui/react-tooltip";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

/** Every icon-only action: a real <button>, an aria-label and a tooltip. No container styling. */
export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, children, className = "", ...rest },
  ref,
) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          ref={ref}
          type="button"
          aria-label={label}
          className={`inline-flex h-10 w-10 items-center justify-center text-muted hover:text-ink ${className}`}
          {...rest}
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={4}
          className="surface z-[60] px-2 py-1 text-[13px] text-ink"
          style={{ boxShadow: "none" }}
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
});

export const ICON = { size: 20, strokeWidth: 1.6 } as const;
