import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { activeSection, SECTIONS } from "@/components/layout/nav";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { buttonClass } from "./Button";
import { BackArrow, Fwd } from "./Fwd";

const isRtl = () => typeof document !== "undefined" && document.documentElement.dir === "rtl";

/** Every page's title block: Amiri 32/40, optional muted subtitle, actions on the end side. */
export function PageHeader({ title, subtitle, actions, className = "" }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; className?: string }) {
  // The section's icon, in the section hue (the page sits inside its data-section).
  const Icon = SECTIONS.find((s) => s.key === activeSection(useLocation().pathname))?.icon;
  return (
    <header data-bare={!subtitle && !actions ? "" : undefined} className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 ${className}`}>
      <div className="min-w-0">
        <h1 className="page-title flex items-center gap-3">
          {Icon && <Icon size={28} strokeWidth={1.6} className="shrink-0 text-accent" aria-hidden="true" />}
          <span className="min-w-0">{title}</span>
        </h1>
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
  return (
    <div className={`flex items-baseline justify-between gap-4 ${className}`}>
      <h2 id={id} className="font-display text-[22px] font-bold leading-snug">
        {title}
      </h2>
      {more && (
        <Link to={more.to} className="shrink-0 text-[14px] text-muted hover:text-accent">
          {more.label}
          <Fwd />
        </Link>
      )}
    </div>
  );
}

interface PrevNextItem {
  to: string;
  caption: ReactNode;
  title: ReactNode;
}

/** The one previous/next block at the end of a sequence (surah, juz, hadith chapter, hadith): two cards. */
export function PrevNext({ label, prev, next }: { label: string; prev?: PrevNextItem | null; next?: PrevNextItem | null }) {
  if (!prev && !next) return null;
  const cls = "card press group flex min-h-16 flex-col justify-center px-4 py-3 hover:bg-ink/[.03]";
  return (
    <nav className="mt-12 grid gap-3 sm:grid-cols-2" aria-label={label}>
      {prev ? (
        <Link to={prev.to} rel="prev" className={cls}>
          <span className="text-[13px] text-muted">
            <BackArrow />
            {prev.caption}
          </span>
          <span className="font-display text-[20px] font-bold leading-snug group-hover:text-accent">{prev.title}</span>
        </Link>
      ) : (
        <span className="hidden sm:block" />
      )}
      {next && (
        <Link to={next.to} rel="next" className={`${cls} items-end text-end`}>
          <span className="text-[13px] text-muted">
            {next.caption}
            <Fwd />
          </span>
          <span className="font-display text-[20px] font-bold leading-snug group-hover:text-accent">{next.title}</span>
        </Link>
      )}
    </nav>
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
 * The one list row (see .list-row in index.css): optional number, title (wraps to 2 lines, never cut
 * mid-name), subtitle, trailing meta / actions. Content lists carry no chevron; grouped menu rows
 * (components/mobile/Grouped) do.
 */
export function ListRow({
  to,
  num,
  title,
  subtitle,
  meta,
  metaAccent,
  actions,
  titleClass = "list-title",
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
  const body = (
    <>
      {num != null && <span className="list-num">{num}</span>}
      <span className="min-w-0 flex-1">
        <span className={`line-clamp-2 block group-hover:text-accent ${titleClass}`}>{title}</span>
        {subtitle && <span className="mt-0.5 block text-[13px] text-muted">{subtitle}</span>}
      </span>
      {meta != null && <span className={`list-meta ${metaAccent ? "!text-accent" : ""}`}>{meta}</span>}
      {actions}
    </>
  );
  return (
    <li className="h-full">
      {to ? (
        <Link to={to} className="group list-row list-row-link h-full">
          {body}
        </Link>
      ) : (
        <div className="list-row h-full">{body}</div>
      )}
    </li>
  );
}
