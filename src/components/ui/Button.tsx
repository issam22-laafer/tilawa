import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "tonal" | "ghost" | "link" | "danger" | "danger-fill";
export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[var(--r-md)] font-medium transition-[background-color,color,border-color,transform] duration-[var(--dur-fast)] active:scale-[.97] active:duration-[var(--dur-press)] disabled:pointer-events-none aria-disabled:pointer-events-none";
// 36px (dense rows; the hit area still reaches 44px on touch), 44px default, 52px hero actions.
const SIZE: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-[14px]",
  md: "h-11 px-4 text-[15px]",
  lg: "h-[52px] px-6 text-[16px]",
};
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "border border-border-strong bg-surface text-text hover:bg-surface-2",
  tonal: "bg-accent-tint text-accent hover:bg-[color-mix(in_oklab,var(--accent-tint)_80%,var(--accent))]",
  ghost: "text-accent hover:bg-surface-2",
  danger: "text-danger hover:bg-surface-2",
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
      {loading ? <Loader2 size={16} strokeWidth={1.8} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
});
