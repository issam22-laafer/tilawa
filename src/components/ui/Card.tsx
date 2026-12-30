import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { IconBadge } from "./IconBadge";

/**
 * The card system, in the manner of a well-printed book:
 *  TileCard  a destination (collection, category, reciter, tool, quick access) as a cell of a ruled grid
 *            (.ledger): cells share hairlines; a small line icon or an index numeral, the title, quiet meta;
 *            "now" is a short accent rule on the top edge; progress is a hairline along the bottom edge.
 *  StatCard  a number with its label.
 * Content blocks use the `.card` panel with a CardLabel (accent dash + label). Lists are ruled rows (ListRow).
 */

/** Destination tiles as soft chips with small corners (like Home's prayer times): two columns on phones, three on tablets, four on desktop. */
export const TILE_GRID = "chip-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
/** Ruled grid for quick-access cells: three columns on phones, six on desktop. */
// Two columns on the narrowest phones, so labels like "Téléchargements" are not split mid-word.
/** Three small tiles a row on phones, two on the narrowest ones (or with large interface text), where a word would split. */
export const SMALL_GRID = "chip-grid grid-cols-[repeat(auto-fill,minmax(max(6rem,calc((100%-1rem)/3)),1fr))]";
export const QUICK_GRID = "chip-grid grid-cols-2 min-[400px]:grid-cols-3 lg:grid-cols-6";

/** A plain line icon in the section accent (no tinted square). */
export function IconSquare({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon size={22} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />;
}

export function TileCard({
  to,
  onClick,
  icon: Icon,
  visual,
  index,
  badge,
  now = false,
  title,
  titleLang,
  subtitle,
  meta,
  progress,
  footer,
  section,
  compact = false,
  current = false,
  action,
}: {
  to?: string;
  onClick?: () => void;
  icon?: LucideIcon;
  /** Replaces the icon (e.g. an initials avatar). */
  visual?: ReactNode;
  /** A small index numeral at the top start ("01"), for ordered collections. */
  index?: ReactNode;
  /** A short word on the top end ("Offline", "Done today"). */
  badge?: ReactNode;
  /** Marks the cell that matters now: accent rule on the top edge. */
  now?: boolean;
  title: ReactNode;
  titleLang?: string;
  subtitle?: ReactNode;
  meta?: ReactNode;
  /** 0–100: a hairline along the bottom edge. */
  progress?: number | null;
  footer?: ReactNode;
  section?: string;
  /** Quick access: icon beside a short label (and the meta line under it, if given). */
  compact?: boolean;
  /** The selected cell when tiles switch a view (Library): its tint, the accent rule, aria-current. */
  current?: boolean;
  /** A control on the top end (e.g. a heart); outside the link, with its own focus. */
  action?: ReactNode;
}) {
  const lead = visual ?? (Icon ? <IconBadge icon={Icon} /> : index != null ? <span className="text-[13px] font-medium tabular-nums text-text-3">{index}</span> : null);
  const head = (lead || badge) && (
    <span className={`flex items-start justify-between gap-2 ${action ? "pe-9" : ""}`}>
      {lead ?? <span />}
      {badge && <span className="text-[13px] font-medium text-accent">{badge}</span>}
    </span>
  );
  const body = compact ? (
    <>
      {Icon && <IconBadge icon={Icon} size="sm" />}
      <span className="min-w-0">
        <span className="line-clamp-2 block hyphens-auto break-words text-[14px] font-medium leading-snug text-text max-[389px]:text-[13px]">{title}</span>
        {meta && <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug tabular-nums text-text-2">{meta}</span>}
      </span>
    </>
  ) : (
    <>
      {head}
      <span className="min-w-0">
        <span
          className={`-mb-1.5 line-clamp-2 block pb-1.5 leading-snug text-text ${titleLang === "ar" ? "font-naskh text-[21px]" : "font-display text-[22px] font-bold"}`}
          lang={titleLang}
          dir={titleLang === "ar" ? "rtl" : undefined}
        >
          {title}
        </span>
        {subtitle && <span className="mt-1 block truncate text-[14px] text-text-2">{subtitle}</span>}
      </span>
      {(meta || footer) && (
        <span className="mt-auto block text-[13px] text-text-3">
          {meta && <span className="line-clamp-2 block leading-snug tabular-nums">{meta}</span>}
          {footer}
        </span>
      )}
      {progress != null && (
        <span className="absolute inset-x-0 bottom-0 h-0.5 bg-surface-3" aria-hidden="true">
          <span className="block h-full bg-accent" style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
        </span>
      )}
    </>
  );
  const cls = `ledger-cell press ${compact ? "min-h-24 !gap-2 !py-3 max-[389px]:!px-2.5" : "min-h-36"}`;
  return (
    <li data-section={section} className="relative">
      {to ? (
        <Link to={to} className={cls} data-now={now || current || undefined} aria-current={current ? "page" : undefined}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={`${cls} w-full`} data-now={now || current || undefined} aria-current={current ? "true" : undefined}>
          {body}
        </button>
      )}
      {action && <span className="absolute end-1.5 top-1.5">{action}</span>}
    </li>
  );
}

export function StatCard({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="border-s-2 border-accent ps-3">
      <p className="text-[28px] font-semibold leading-none tabular-nums text-text">{value}</p>
      <p className="mt-1.5 text-[13px] text-text-2">{label}</p>
    </div>
  );
}

/** Placeholder with a cell's exact size. */
export function TileSkeleton() {
  return (
    <li aria-hidden="true">
      <span className="ledger-cell min-h-36">
        <span className="skeleton block h-5 w-5" />
        <span className="space-y-2">
          <span className="skeleton block h-4 w-3/4" />
          <span className="skeleton block h-3 w-1/2" />
        </span>
      </span>
    </li>
  );
}
