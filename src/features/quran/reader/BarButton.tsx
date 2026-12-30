import { forwardRef, type ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";

/** One labelled action of the phone reading bar: an icon over its name, like the tabs it stands in for. */
export const BarButton = forwardRef<HTMLButtonElement, { icon: LucideIcon; label: string; pressed?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>>(function BarButton({ icon: Icon, label, pressed, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={pressed}
      className={`press flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[13px] ${pressed ? "font-semibold text-text" : "font-medium text-text-2"}`}
      {...rest}
    >
      <span className={`inline-flex h-7 w-12 items-center justify-center rounded-full text-accent transition-colors duration-[var(--dur-fast)] ${pressed ? "bg-accent-tint" : ""}`}>
        <Icon size={22} strokeWidth={pressed ? 2 : 1.75} aria-hidden="true" />
      </span>
      <span className="max-w-full truncate px-0.5 @max-[340px]:px-0 @max-[340px]:text-[11.5px]">{label}</span>
    </button>
  );
});
