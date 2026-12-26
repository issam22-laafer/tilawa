import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";

/**
 * iOS-style "inset grouped" list: a small muted section header, rows on a rounded surface card,
 * hairlines inset from the start (they begin after the icon). Rows are 56px+, full-width targets.
 */
/** `section` gives the group's icons that section's hue (data-section in index.css). */
export function Group({ id, title, children, footer, section }: { id?: string; title?: ReactNode; children: ReactNode; footer?: ReactNode; section?: string }) {
  return (
    <section id={id} data-section={section} className="mt-10 first:mt-2 md:mt-20">
      {title && (
        <h2 className="mb-3 flex items-center gap-3 font-display text-[26px] font-bold leading-snug text-text">
          <span className="h-6 w-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />
          {title}
        </h2>
      )}
      <ul className="border-y border-border">{children}</ul>
      {footer && <p className="mt-2 px-4 text-[13px] leading-[1.6] text-text-3">{footer}</p>}
    </section>
  );
}

interface RowProps {
  icon?: LucideIcon;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  to?: string;
  onClick?: () => void;
  chevron?: boolean;
  danger?: boolean;
  /** This row's own hue, when the group mixes sections (More page). */
  section?: string;
}

export function Row({ icon: Icon, title, subtitle, trailing, to, onClick, chevron = !!(to || onClick), danger, section }: RowProps) {
  const Chevron = typeof document !== "undefined" && document.documentElement.dir === "rtl" ? ChevronLeft : ChevronRight;
  const body = (
    <>
      {Icon && <IconBadge icon={Icon} className={`my-2 ${danger ? "!bg-danger !text-on-accent" : ""}`} />}
      {/* The separator lives on this part, so it starts after the icon (inset hairline). */}
      <span className="flex min-h-14 min-w-0 flex-1 items-center gap-3 pe-4 [li+li_&]:border-t [li+li_&]:border-border">
        {/* Very narrow (or large text): the value goes under the label instead of squeezing it. */}
        <span className="flex min-w-0 flex-1 items-center gap-3 @max-[300px]:flex-col @max-[300px]:items-start @max-[300px]:gap-0 @max-[300px]:py-3">
        <span className="min-w-0 flex-1 py-3 @max-[300px]:py-0">
          <span className={`block break-words hyphens-auto text-[16px] leading-snug ${danger ? "text-danger" : "text-text"}`}>{title}</span>
          {subtitle && <span className="mt-0.5 line-clamp-2 block text-[14px] leading-snug text-text-2">{subtitle}</span>}
        </span>
        {/* The current value: up to 45% of the row, wrapping, so a long name never widens the page. */}
        {trailing && <span className="min-w-0 max-w-[45%] text-end text-[14px] text-text-2 @max-[300px]:max-w-full @max-[300px]:text-start">{trailing}</span>}
        </span>
        {chevron && <Chevron size={18} strokeWidth={1.5} className="shrink-0 text-text-3" aria-hidden="true" />}
      </span>
    </>
  );
  const cls = "press flex w-full items-center gap-3 ps-4 text-start hover:bg-surface-2";
  return (
    <li data-section={section} className="@container">
      {to ? (
        <Link to={to} className={cls}>
          {body}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cls}>
          {body}
        </button>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}
