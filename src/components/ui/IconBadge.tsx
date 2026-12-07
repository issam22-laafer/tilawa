import type { LucideIcon } from "lucide-react";

const SIZE = { sm: ["h-8 w-8", 16], md: ["h-10 w-10", 20], lg: ["h-12 w-12", 24] } as const;

/**
 * A section's icon: a soft squircle, the section tint behind, the section hue on the icon (it follows the nearest
 * data-section). The one way a section shows its colour next to a title, row or tile.
 */
export function IconBadge({ icon: Icon, size = "md", className = "" }: { icon: LucideIcon; size?: keyof typeof SIZE; className?: string }) {
  const [box, px] = SIZE[size];
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-[var(--r-md)] bg-accent-tint text-accent ${box} ${className}`} aria-hidden="true">
      <Icon size={px} strokeWidth={1.5} />
    </span>
  );
}
