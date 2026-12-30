import type { ReactNode } from "react";
import { ayahNumber } from "@/lib/format";
import { MARK_WIDTH } from "./setLines";

/** One end of a plaque: notched corners and a point with a small diamond. The other end mirrors it. */
function Cap({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 26 34" preserveAspectRatio="none" aria-hidden="true" className={`h-full w-auto shrink-0 ${flip ? "-ms-px -scale-x-100" : "-me-px"}`} style={{ aspectRatio: "26 / 34" }}>
      <path d="M26 .5H20A6 6 0 0 1 14 6.500C14 11.500 12 13.500 8.500 14.800L1 17L8.500 19.200C12 20.500 14 22.500 14 27.500A6 6 0 0 1 20 33.500H26" className="fill-surface-2 stroke-border-input" vectorEffect="non-scaling-stroke" />
      <path d="M12.500 13.600L15.900 17L12.500 20.400L9.100 17Z" className="fill-on-surface-variant" />
    </svg>
  );
}

/** The plaque of a printed mushaf, round the number of a page. */
export function Plaque({ height, className = "", children }: { height: number; className?: string; children: ReactNode }) {
  return (
    // The ends are drawn, not text: they stay on their side whatever the direction.
    <div dir="ltr" className={`flex items-stretch ${className}`} style={{ height }}>
      <Cap />
      <div dir="auto" className="min-w-0 flex-1 border-y border-border-strong bg-surface-2">
        {children}
      </div>
      <Cap flip />
    </div>
  );
}

/** Eight petals round the number, as points on two circles. */
const PETALS = (() => {
  const at = (r: number, k: number) => `${(12 + r * Math.sin((k * Math.PI) / 8)).toFixed(2)} ${(14 - r * Math.cos((k * Math.PI) / 8)).toFixed(2)}`;
  return `M${at(9.6, 1)}${Array.from({ length: 8 }, (_, i) => `A4.300 4.300 0 0 1 ${at(9.6, 2 * i + 3)}`).join("")}Z`;
})();

/** The number that ends an ayah, in its medallion: drawn, so that it is the same in every font and stays quiet beside the text. */
export function AyahMark({ ayah, marked }: { ayah: number; /** The reader's flag is on it. */ marked?: boolean }) {
  return (
    <span className="ayah-mark" style={{ width: `${MARK_WIDTH}em` }}>
      <svg viewBox="0 0 24 28" aria-hidden="true">
        <path d="M12 0L14.200 3.200H9.800ZM12 28L14.200 24.800H9.800Z" className={marked ? "fill-accent" : "fill-border-input"} />
        <path d={PETALS} className={marked ? "fill-accent stroke-accent" : "fill-surface-2 stroke-border-input"} strokeWidth="1" />
      </svg>
      <span className={marked ? "!text-on-accent" : undefined} data-digits={ayah > 99 ? 3 : ayah > 9 ? 2 : 1}>{ayahNumber(ayah)}</span>
    </span>
  );
}
