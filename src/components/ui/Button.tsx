import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "tonal" | "ghost" | "link" | "danger" | "danger-fill";
export type ButtonSize = "sm" | "md" | "lg";

// Quiet pills: 40px (44px on touch), 15px/500, an 18px icon on the start side with an 8px gap.
const BASE =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background-color,color,border-color,transform] duration-[var(--dur-fast)] active:scale-[.97] active:duration-[80ms] disabled:pointer-events-none aria-disabled:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0";
const SIZE: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-[14px]",
  md: "h-10 px-4 text-[15px]",
  lg: "h-12 px-6 text-[16px]",
};
/**
 * Variants. Every one reads as a button at rest (fill or outline) and lights up in the section colour on hover.
 * Tonal: the section tint with its hue (soft, for "on" states and second actions inside a section).
 */
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "border border-border-input text-text hover:border-accent hover:bg-accent-tint hover:text-on-tint",
  tonal: "border border-transparent bg-accent-tint text-on-tint hover:border-accent hover:bg-[color-mix(in_oklab,var(--accent)_16%,var(--accent-tint))]",
  // A soft fill at rest, so inline actions (listen, copy, share, reset) don't read as plain text.
  ghost: "bg-surface-2 text-text hover:bg-accent-tint hover:text-on-tint",
  danger: "border border-danger text-danger hover:bg-[color-mix(in_oklab,var(--danger)_8%,transparent)]",
  "danger-fill": "bg-danger text-on-accent hover:bg-[color-mix(in_oklab,var(--danger)_88%,var(--text))]",
  link: "link",
};

/**
 * Class string for button-looking elements (also for <Link>). One primary per screen; secondary for second
 * actions; tonal inside cards; ghost for inline actions. Link variant = inline navigation only.
 * On coarse pointers every size grows to at least 44px.
 */
export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", extra = "") {
  if (variant === "link") return `link inline-flex items-center gap-1.5 pointer-coarse:min-h-11 ${extra}`;
  return `${BASE} ${SIZE[size]} ${VARIANT[variant]} pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${extra}`;
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  loading?: boolean;
  full?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "secondary", size = "md", icon, loading, full, className = "", children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, `${full ? "w-full" : ""} ${className}`)}
      {...rest}
    >
      {loading ? <Loader2 size={18} strokeWidth={1.8} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
});
