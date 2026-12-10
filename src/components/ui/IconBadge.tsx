import type { LucideIcon } from "lucide-react";

const SIZE = { sm: ["h-8 w-8", 18], md: ["h-10 w-10", 20], lg: ["h-12 w-12", 24] } as const;

/**
 * A row's or section's icon: a solid jewel tile in the section hue with the icon in paper colour (follows the
 * nearest data-section; app pages in data-section="neutral" get a quiet --tile instead), in a fixed box so rows
 * stay aligned. on-accent on every hue is checked ≥4.5:1.
 */
export function IconBadge({ icon: Icon, size = "md", className = "" }: { icon: LucideIcon; size?: keyof typeof SIZE; className?: string }) {
  const [box, px] = SIZE[size];
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-[30%] bg-[var(--tile)] text-[var(--on-tile)] ${box} ${className}`} aria-hidden="true">
      <Icon size={px} strokeWidth={1.75} />
    </span>
  );
}
