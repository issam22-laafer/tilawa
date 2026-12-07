import type { LucideIcon } from "lucide-react";

const SIZE = { sm: ["h-8 w-8", 18], md: ["h-10 w-10", 20], lg: ["h-12 w-12", 24] } as const;

/**
 * A row's or section's icon: a plain line icon in the section accent, in a fixed box so rows stay aligned.
 * No tinted tile behind it (the quiet, printed look: colour on the stroke only).
 */
export function IconBadge({ icon: Icon, size = "md", className = "" }: { icon: LucideIcon; size?: keyof typeof SIZE; className?: string }) {
  const [box, px] = SIZE[size];
  return (
    <span className={`inline-flex shrink-0 items-center justify-center text-accent ${box} ${className}`} aria-hidden="true">
      <Icon size={px} strokeWidth={1.5} />
    </span>
  );
}
