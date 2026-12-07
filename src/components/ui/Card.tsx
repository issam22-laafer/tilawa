import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

/**
 * The card system: every card on every page is one of these.
 *  TileCard  a destination (collection, category, reciter, tool, quick access): visual at the top start,
 *            optional badge at the top end, then title, subtitle, meta, optional footer (progress).
 *  StatCard  a number with its label (review counts).
 * Content blocks (prayer, continue reading, hadith, dhikr) use the `.card` surface with a CardLabel header.
 * Lists use ListRow (components/ui/Page) inside ROWS_GRID / TILE_GRID.
 */

/** Grid for tile cards: two columns on phones, three on tablets, four on desktop. */
export const TILE_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 [&>li]:min-w-0";
/** Grid for small quick-access tiles: three columns on phones, six on desktop. */
export const QUICK_GRID = "grid grid-cols-3 gap-3 lg:grid-cols-6 [&>li]:min-w-0";

const CARD = "card press relative flex h-full flex-col gap-3 p-4 text-start hover:border-border-strong";

/** The tinted 40px icon square used by every tile and row. */
export function IconSquare({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-md)] bg-accent-tint text-accent" aria-hidden="true">
      <Icon size={20} strokeWidth={1.5} />
    </span>
  );
}

export function TileCard({
  to,
  onClick,
  icon,
  visual,
  badge,
  title,
  titleLang,
  subtitle,
  meta,
  footer,
  section,
  compact = false,
  action,
}: {
  to?: string;
  onClick?: () => void;
  icon?: LucideIcon;
  /** Replaces the icon square (e.g. an initials avatar). */
  visual?: ReactNode;
  badge?: ReactNode;
  title: ReactNode;
  titleLang?: string;
  subtitle?: ReactNode;
  meta?: ReactNode;
  footer?: ReactNode;
  section?: string;
  /** Quick-access size: icon and a short label only. */
  compact?: boolean;
  /** A control on the top end (e.g. a heart); sits outside the link so it has its own focus. */
  action?: ReactNode;
}) {
  const body = (
    <>
      <span className={`flex items-start justify-between gap-2 ${action ? "pe-10" : ""}`}>
        {visual ?? (icon && <IconSquare icon={icon} />)}
        {badge}
      </span>
      <span className="min-w-0">
        <span className={`line-clamp-2 block font-semibold leading-snug text-text ${compact ? "text-[14px] font-medium" : "text-[16px]"}`} lang={titleLang} dir={titleLang === "ar" ? "rtl" : undefined}>
          {title}
        </span>
        {subtitle && <span className="mt-0.5 block truncate text-[14px] text-text-2">{subtitle}</span>}
        {meta && <span className="mt-0.5 block truncate text-[13px] text-text-3">{meta}</span>}
      </span>
      {footer && <span className="mt-auto block pt-1">{footer}</span>}
    </>
  );
  const cls = `${CARD} ${compact ? "min-h-24" : "min-h-36"}`;
  return (
    <li data-section={section} className="relative">
      {to ? (
        <Link to={to} className={cls}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={`${cls} w-full`}>
          {body}
        </button>
      )}
      {action && <span className="absolute end-2 top-2">{action}</span>}
    </li>
  );
}

export function StatCard({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="card p-4">
      <p className="text-[28px] font-semibold leading-none tabular-nums text-text">{value}</p>
      <p className="mt-1.5 text-[13px] text-text-2">{label}</p>
    </div>
  );
}

/** Placeholder with a tile's exact size. */
export function TileSkeleton() {
  return (
    <li className="card flex min-h-36 flex-col gap-3 p-4" aria-hidden="true">
      <span className="skeleton block h-10 w-10 !rounded-[var(--r-md)]" />
      <span className="mt-auto space-y-2">
        <span className="skeleton block h-4 w-3/4" />
        <span className="skeleton block h-3 w-1/2" />
      </span>
    </li>
  );
}
