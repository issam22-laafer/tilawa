import type { ReactNode } from "react";
import { Info, Lightbulb, TriangleAlert, type LucideIcon } from "lucide-react";

/**
 * A note or tip (see .note): info (honey) for what the user must not miss, tip (section colour) for how-to and
 * calls to action, warning for fixable problems. `icon` replaces the tone's default icon.
 */
export function Note({ children, tone = "info", icon, className = "" }: { children: ReactNode; tone?: "info" | "tip" | "warning"; icon?: LucideIcon; className?: string }) {
  const Icon = icon ?? (tone === "warning" ? TriangleAlert : tone === "tip" ? Lightbulb : Info);
  return (
    <div role="note" data-tone={tone} className={`note ${className}`}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * Badge: 22px, a word on the section tint ("Meccan", "Now", "Sahih", "Offline"). Never colour alone.
 * tone="neutral" for states that must not read as good/bad (hadith grades).
 */
export function Badge({ children, tone = "accent", className = "" }: { children: ReactNode; tone?: "accent" | "neutral" | "warning" | "danger"; className?: string }) {
  // A small printed tag: outlined, square-ish, never a filled pill.
  const TONE = {
    accent: "text-accent border-[color-mix(in_oklab,var(--accent)_40%,transparent)]",
    neutral: "text-text-2 border-border-strong",
    warning: "text-warning border-[color-mix(in_oklab,var(--warning)_40%,transparent)]",
    danger: "text-danger border-[color-mix(in_oklab,var(--danger)_40%,transparent)]",
  };
  return <span className={`inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-[13px] font-medium leading-none ${TONE[tone]} ${className}`}>{children}</span>;
}

/** Linear progress: 4px, --surface-3 track, accent fill, rounded ends. Fills in the reading direction. */
export function ProgressBar({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} className={`block h-1 overflow-hidden rounded-full bg-surface-3 ${className}`}>
      <span className="block h-full rounded-full bg-accent transition-[width] duration-[var(--dur-base)]" style={{ width: `${v}%` }} />
    </span>
  );
}

/** Progress ring (40–160px) with the value as text in the middle. */
export function ProgressRing({ value, size = 48, stroke, label, children }: { value: number; size?: number; stroke?: number; label: string; children?: ReactNode }) {
  const v = Math.max(0, Math.min(100, value));
  const w = stroke ?? (size >= 120 ? 8 : size >= 64 ? 6 : 4);
  const r = (size - w) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={w} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={w}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className="transition-[stroke-dashoffset] duration-[var(--dur-base)]"
        />
      </svg>
      {children != null && <span className="relative text-center text-[13px] font-medium leading-tight tabular-nums text-text">{children}</span>}
    </span>
  );
}

/** Reciters have no photos: a circle on the accent tint with one or two initials in the current script. */
export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  // Without the article (العفاسي → ع, Al-Husary → H), and Arabic letters kept apart rather than joined.
  const words = name
    .split(/[\s-]+/)
    .map((w) => w.replace(/^(ال(?=..)|(al|el|as|ad|ash|ar|at|az)$)/i, "").replace(/[^\p{L}]/gu, ""))
    .filter(Boolean);
  const initials = [words[0], words.length > 1 ? words[words.length - 1] : ""].map((w) => w?.[0] ?? "").filter(Boolean).join(/[\u0600-\u06ff]/.test(name) ? "\u200c" : "").toUpperCase();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent-tint font-semibold text-accent"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/** A skeleton block with the final layout's size. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton block ${className}`} aria-hidden="true" />;
}

/** Card header: a short accent dash and a small label (no icon tile). The icon prop is accepted and not drawn. */
export function CardLabel({ children }: { icon?: unknown; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2.5 text-[13px] font-medium text-text-2">
      <span className="h-0.5 w-4 shrink-0 rounded-full bg-accent" aria-hidden="true" />
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}
