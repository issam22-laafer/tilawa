import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { activeSection, SECTIONS } from "@/components/layout/nav";
import { IconBadge } from "./IconBadge";
import { useTranslation } from "react-i18next";
import { AlertCircle, ChevronLeft, ChevronRight, WifiOff, type LucideIcon } from "lucide-react";
import { Button, buttonClass } from "./Button";

const isRtl = () => typeof document !== "undefined" && document.documentElement.dir === "rtl";

export interface Crumb {
  to?: string;
  label: ReactNode;
}

/**
 * Every page opens with its header: optional breadcrumbs (desktop), the section icon on its tint, the title, an
 * optional one-line subtitle in --text-2 and actions on the end side.
 * On phones the title is the large title under the app bar, which takes it over once scrolled away.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  crumbs,
  className = "",
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  crumbs?: Crumb[];
  className?: string;
  children?: ReactNode;
}) {
  // The section's icon on its tint before the title (desktop; phones show it in the app bar).
  const section = SECTIONS.find((s) => s.key === activeSection(useLocation().pathname));
  return (
    <header className={`pb-2 ${className}`}>
      {crumbs && crumbs.length > 0 && <Breadcrumbs items={crumbs} />}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-4">
          {section && <IconBadge icon={section.icon} size="lg" className="max-md:hidden" />}
          <div className="min-w-0">
            <h1 className="page-title">{title}</h1>
            {subtitle && <div className="mt-1 text-[15px] leading-[1.6] text-text-2">{subtitle}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/** "Hadith › Sahih al-Bukhari › Revelation" above deep pages (desktop; phones have the app bar's back). */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t } = useTranslation();
  const Sep = isRtl() ? ChevronLeft : ChevronRight;
  return (
    <nav aria-label={t("nav.breadcrumbs")} className="crumb mb-3 print:hidden">
      <ol className="flex flex-wrap items-center gap-1 text-[14px] text-text-2">
        {items.map((c, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <Sep size={14} strokeWidth={1.5} className="shrink-0 text-text-3" aria-hidden="true" />}
            {c.to && i < items.length - 1 ? (
              <Link to={c.to} className="truncate rounded-[var(--r-sm)] font-medium text-accent hover:underline">
                {c.label}
              </Link>
            ) : (
              <span className="truncate" aria-current={i === items.length - 1 ? "page" : undefined}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Back to the parent page: a chevron + the parent's title at the top start of the content (desktop).
 * On phones the app bar's back button replaces it (.crumb is hidden there).
 */
export function BackLink({ to, label }: { to: string; label: ReactNode }) {
  const Chevron = isRtl() ? ChevronRight : ChevronLeft;
  return (
    <p className="crumb mb-3 print:hidden">
      <Link to={to} className="press -ms-2 inline-flex min-h-9 items-center gap-1 rounded-[var(--r-sm)] ps-1 pe-3 text-[14px] text-text-2 hover:bg-surface-2 hover:text-text">
        <Chevron size={18} strokeWidth={1.5} aria-hidden="true" />
        {label}
      </Link>
    </p>
  );
}

/** A block heading inside a page (18/600) with an optional ghost "see all" on the end side. */
export function SectionHeader({ id, title, more, className = "" }: { id?: string; title: ReactNode; more?: { to: string; label: ReactNode }; className?: string }) {
  return (
    <div className={`flex min-h-11 items-center justify-between gap-4 ${className}`}>
      <h2 id={id} className="flex items-center gap-3 font-display text-[26px] font-bold leading-snug text-text">
        <span className="h-6 w-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />
        {title}
      </h2>
      {more && (
        <Link to={more.to} className="link shrink-0 text-[15px]">
          {more.label}
          <span aria-hidden="true">{isRtl() ? " ←" : " →"}</span>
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

/** The one previous/next block at the end of a sequence (surah, juz, hadith chapter, hadith): two equal 64px buttons. */
export function PrevNext({ label, prev, next }: { label: string; prev?: PrevNextItem | null; next?: PrevNextItem | null }) {
  if (!prev && !next) return null;
  const Back = isRtl() ? ChevronRight : ChevronLeft;
  const Fwd = isRtl() ? ChevronLeft : ChevronRight;
  // Two cells of one ruled grid, like the tiles.
  const cls = "ledger-cell press group !flex-row !items-center !gap-3 min-h-16 !py-3";
  return (
    <nav className="ledger mt-12 grid-cols-2" aria-label={label}>
      {prev ? (
        <Link to={prev.to} rel="prev" className={cls}>
          <Back size={20} strokeWidth={1.5} className="shrink-0 text-text-3" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[13px] font-medium text-text-3">{prev.caption}</span>
            <span className="block truncate text-[16px] font-medium text-text group-hover:text-accent">{prev.title}</span>
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link to={next.to} rel="next" className={`${cls} justify-end text-end`}>
          <span className="min-w-0">
            <span className="block text-[13px] font-medium text-text-3">{next.caption}</span>
            <span className="block truncate text-[16px] font-medium text-text group-hover:text-accent">{next.title}</span>
          </span>
          <Fwd size={20} strokeWidth={1.5} className="shrink-0 text-text-3" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** Empty state: a 32px icon in a tint circle, an 18/600 title, one sentence, one button. */
export function EmptyState({
  title,
  text,
  action,
}: {
  /** Kept for callers; the preview's empty state has no icon. */
  icon?: LucideIcon;
  title: ReactNode;
  text?: ReactNode;
  action?: { to?: string; onClick?: () => void; label: ReactNode };
}) {
  return (
    // The preview's empty state: one Amiri line, a muted sentence, and a primary button that leads somewhere.
    <div className="flex flex-col items-center px-4 py-16 text-center">
      <p className="font-display text-[24px] font-bold text-text">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[15px] text-text-2">{text}</p>}
      {action &&
        (action.to ? (
          <Link to={action.to} className={buttonClass("primary", "md", "mt-6")}>
            {action.label}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className={buttonClass("primary", "md", "mt-6")}>
            {action.label}
          </button>
        ))}
    </div>
  );
}

/** Error state: what failed, what to do, Retry. Offline gets its own calm copy (never red). */
export function ErrorState({ message, onRetry, offline = typeof navigator !== "undefined" && !navigator.onLine, offlineText }: { message?: ReactNode; onRetry?: () => void; offline?: boolean; offlineText?: ReactNode }) {
  const { t } = useTranslation();
  const Icon = offline ? WifiOff : AlertCircle;
  return (
    <div className="flex items-start gap-3 py-4" role={offline ? "status" : "alert"}>
      <Icon size={20} strokeWidth={1.5} className={`mt-0.5 shrink-0 ${offline ? "text-text-2" : "text-danger"}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={offline ? "text-text-2" : "text-danger"}>{offline ? (offlineText ?? t("common.offlineNeedsNet")) : (message ?? t("common.loadError"))}</p>
        {onRetry && !offline && (
          <Button size="sm" variant="secondary" className="mt-3" onClick={onRetry}>
            {t("common.retry")}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * The one list row: optional number badge (40px rounded square), title (16/500, wraps to 2 lines, never cut
 * mid-name), subtitle (14px --text-2), trailing meta / actions. The whole row is one link.
 */
export function ListRow({
  to,
  num,
  leading,
  title,
  subtitle,
  meta,
  metaAccent,
  actions,
  titleClass = "list-title",
}: {
  to?: string;
  num?: ReactNode;
  leading?: ReactNode;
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
      {leading}
      <span className="min-w-0 flex-1">
        <span className={`line-clamp-2 block ${titleClass}`}>{title}</span>
        {subtitle && <span className="mt-0.5 block text-[14px] text-text-2">{subtitle}</span>}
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

/** Caption above a group of rows inside a section (a day in History, a surah in Review, recent searches). */
export function GroupCaption({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h3 className={`mt-6 mb-2 px-1 text-[13px] font-medium text-text-3 first:mt-0 ${className}`}>{children}</h3>;
}
