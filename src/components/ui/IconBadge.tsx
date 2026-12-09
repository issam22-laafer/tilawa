import type { LucideIcon } from "lucide-react";

const SIZE = { sm: ["h-8 w-8", 18], md: ["h-10 w-10", 20], lg: ["h-12 w-12", 24] } as const;

/**
 * A row's or section's icon: the section hue on its tint, in a soft squircle (follows the nearest data-section),
 * in a fixed box so rows stay aligned.
 */
export function IconBadge({ icon: Icon, size = "md", className = "" }: { icon: LucideIcon; size?: keyof typeof SIZE; className?: string }) {
  const [box, px] = SIZE[size];
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-[30%] bg-accent-tint text-accent ${box} ${className}`} aria-hidden="true">
      <Icon size={px} strokeWidth={1.75} />
    </span>
  );
}
