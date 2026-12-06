import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "link" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[8px] font-medium transition-[background-color,color,border-color,transform] duration-150 active:scale-[.98] disabled:pointer-events-none aria-disabled:pointer-events-none";
const SIZE: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[14px]",
  md: "h-10 px-4 text-[15px]",
  lg: "h-12 px-5 text-[16px]",
};
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover", // always Quran green, whatever the section
  secondary: "border border-line text-ink hover:bg-ink/[.06]",
  ghost: "text-ink hover:bg-ink/[.06]",
  danger: "border border-error text-error hover:bg-error/[.08]",
  link: "link",
};

/**
 * Class string for button-looking elements (also for <Link>). Link variant = inline navigation only,
 * never actions. On coarse pointers every size grows to at least 44px.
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
