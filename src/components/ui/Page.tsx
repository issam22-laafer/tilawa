import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { buttonClass } from "./Button";

const isRtl = () => typeof document !== "undefined" && document.documentElement.dir === "rtl";

/** Every page's title block: Amiri 32/40, optional muted subtitle, actions on the end side. */
export function PageHeader({ title, subtitle, actions, className = "" }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <header className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 ${className}`}>
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] leading-[1.7] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/**
 * Back to the parent page: a chevron + the parent's title at the top start of the content (desktop).
 * On phones the app bar's back button replaces it (.crumb is hidden there).
 */
export function BackLink({ to, label }: { to: string; label: ReactNode }) {
  const Chevron = isRtl() ? ChevronRight : ChevronLeft;
  return (
    <p className="crumb mb-4 print:hidden">
      <Link to={to} className="press -ms-2 inline-flex min-h-9 items-center gap-1 rounded-full ps-1 pe-3 text-[14px] text-muted hover:bg-ink/[.06] hover:text-ink">
        <Chevron size={18} strokeWidth={1.75} aria-hidden="true" />
        {label}
      </Link>
    </p>
  );
}

/** A block heading inside a page (Amiri 22) with an optional "see all" link on the end side. */
export function SectionHeader({ id, title, more, className = "" }: { id?: string; title: ReactNode; more?: { to: string; label: ReactNode }; className?: string }) {
  const Chevron = isRtl() ? ChevronLeft : ChevronRight;
  return (
    <div className={`flex items-baseline justify-between gap-4 ${className}`}>
      <h2 id={id} className="font-display text-[22px] font-bold leading-snug">
        {title}
      </h2>
      {more && (
        <Link to={more.to} className="inline-flex shrink-0 items-center gap-0.5 text-[14px] text-muted hover:text-accent">
          {more.label}
          <Chevron size={16} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

/** Empty state: icon, title, one line, and a primary action. */
export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: ReactNode; text?: ReactNode; action?: { to?: string; onClick?: () => void; label: ReactNode } }) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <Icon size={44} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
      <p className="mt-4 text-[17px] font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[15px] text-muted">{text}</p>}
      {action &&
        (action.to ? (
          <Link to={action.to} className={buttonClass("primary", "md", "mt-5")}>
            {action.label}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className={buttonClass("primary", "md", "mt-5")}>
            {action.label}
          </button>
        ))}
    </div>
  );
}

/**
 * The one list row: optional number badge, title (wraps to 2 lines, never cut mid-name), subtitle,
 * trailing meta / actions, and a chevron when the whole row is a link.
 */
export function ListRow({
  to,
  num,
  title,
  subtitle,
  meta,
  metaAccent,
  actions,
  titleClass = "font-display text-[21px] font-bold leading-snug",
}: {
  to?: string;
  num?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  metaAccent?: boolean;
  actions?: ReactNode;
  titleClass?: string;
}) {
  const Chevron = isRtl() ? ChevronLeft : ChevronRight;
  const body = (
    <>
      {num != null && <span className="w-8 shrink-0 pt-1 text-[14px] text-muted tabular-nums">{num}</span>}
      <span className="min-w-0 flex-1">
        <span className={`line-clamp-2 block group-hover:text-accent ${titleClass}`}>{title}</span>
        {subtitle && <span className="mt-0.5 block text-[13px] text-muted">{subtitle}</span>}
      </span>
      {meta != null && <span className={`shrink-0 pt-1 text-end text-[13px] ${metaAccent ? "text-accent" : "text-muted"}`}>{meta}</span>}
      {actions}
      {to && <Chevron size={18} strokeWidth={1.75} className="mt-1.5 shrink-0 text-faint" aria-hidden="true" />}
    </>
  );
  const cls = "group -mx-2 flex h-full items-start gap-3 rounded-[6px] border-b border-rule px-2 py-4 hover:bg-ink/[.04]";
  return <li className="h-full">{to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
}
