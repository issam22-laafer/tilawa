import type { ReactNode } from "react";
import { Check } from "lucide-react";

/**
 * Filter chip: 36px pill with a hairline; selected = accent tint, accent text and a leading check.
 * Use role="radio" inside a radiogroup for single choice (aria-checked), or leave it a toggle (aria-pressed).
 */
export function Chip({
  selected,
  role,
  onClick,
  children,
  size = "md",
  check = true,
  ...rest
}: {
  selected: boolean;
  role?: "radio";
  onClick: () => void;
  children: ReactNode;
  size?: "sm" | "md";
  /** Leading check mark when selected (off for chips that are numbers or single glyphs). */
  check?: boolean;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role === "radio" ? selected : undefined}
      aria-pressed={role ? undefined : selected}
      onClick={onClick}
      className={`press inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap relative rounded-full border text-[14px] after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] ${
        size === "sm" ? "min-w-9 px-3" : "px-3.5"
      } ${selected ? "border-border-input bg-accent-tint font-semibold text-text" : "border-border-input text-text-2 hover:border-accent hover:bg-accent-tint hover:text-on-tint"}`}
      {...rest}
    >
      {selected && check && size === "md" && <Check size={16} strokeWidth={2} className="-ms-0.5 shrink-0 text-accent" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** A single-line row of chips that scrolls sideways (no scrollbar). */
export function ChipRow({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`} role="radiogroup" aria-label={label}>
      {children}
    </div>
  );
}
