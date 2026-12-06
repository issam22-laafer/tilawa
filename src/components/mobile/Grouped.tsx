import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";

/**
 * iOS-style "inset grouped" list: a small muted section header, rows on a rounded surface card,
 * hairlines inset from the start (they begin after the icon). Rows are 56px+, full-width targets.
 */
/** `section` gives the group's icons that section's hue (data-section in index.css). */
export function Group({ id, title, children, footer, section }: { id?: string; title?: ReactNode; children: ReactNode; footer?: ReactNode; section?: string }) {
  return (
    <section id={id} data-section={section} className="mt-6 first:mt-2">
      {title && <h2 className="mb-2 px-4 text-[13px] font-semibold text-muted">{title}</h2>}
      <ul className="overflow-hidden card">{children}</ul>
      {footer && <p className="mt-2 px-4 text-[13px] leading-[1.6] text-faint">{footer}</p>}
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
      {Icon && (
        <span className={`my-2.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${danger ? "bg-error/10 text-error" : "bg-accent/10 text-accent"}`}>
          <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
      )}
      {/* The separator lives on this part, so it starts after the icon (inset hairline). */}
      <span className="flex min-h-14 min-w-0 flex-1 items-center gap-3 pe-4 [li+li_&]:border-t [li+li_&]:border-rule">
        <span className="min-w-0 flex-1 py-3">
          <span className={`block truncate text-[16px] ${danger ? "text-error" : "text-ink"}`}>{title}</span>
          {subtitle && <span className="block truncate text-[13px] text-muted">{subtitle}</span>}
        </span>
        {trailing && <span className="shrink-0 text-[14px] text-muted">{trailing}</span>}
        {chevron && <Chevron size={18} strokeWidth={1.75} className="shrink-0 text-faint" aria-hidden="true" />}
      </span>
    </>
  );
  const cls = "press flex w-full items-center gap-3 ps-4 text-start";
  return (
    <li data-section={section}>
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
