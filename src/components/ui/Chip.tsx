import type { ReactNode } from "react";

/**
 * Pill filter chip: outlined in --line; selected = the solid tint + weight. Use role="radio" inside a
 * radiogroup for single choice (aria-checked), or leave it a toggle button (aria-pressed).
 */
export function Chip({
  selected,
  role,
  onClick,
  children,
  size = "md",
  ...rest
}: {
  selected: boolean;
  role?: "radio";
  onClick: () => void;
  children: ReactNode;
  size?: "sm" | "md";
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role === "radio" ? selected : undefined}
      aria-pressed={role ? undefined : selected}
      onClick={onClick}
      className={`press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border whitespace-nowrap transition-colors ${
        size === "sm" ? "h-9 min-w-9 px-3 text-[14px]" : "h-9 px-4 text-[14px]"
      } ${selected ? "tint border-transparent font-semibold" : "border-line text-muted hover:bg-ink/[.06] hover:text-ink"}`}
      {...rest}
    >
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
