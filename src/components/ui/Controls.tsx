import * as RSlider from "@radix-ui/react-slider";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/**
 * SegmentedControl (role="radiogroup"): one outlined group, the selected item tinted ink.
 * Arrow keys move the selection (RTL-aware); only the selected item is in the tab order.
 */
export function SegmentedControl<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className = "",
  size = "md",
}: {
  value: T;
  options: { value: T; label: ReactNode; disabled?: boolean }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = options.filter((o) => !o.disabled);

  function onKey(e: KeyboardEvent) {
    const rtl = getComputedStyle(ref.current!).direction === "rtl";
    const next = e.key === (rtl ? "ArrowLeft" : "ArrowRight") || e.key === "ArrowDown";
    const prev = e.key === (rtl ? "ArrowRight" : "ArrowLeft") || e.key === "ArrowUp";
    if (!next && !prev && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const i = enabled.findIndex((o) => o.value === value);
    const j = e.key === "Home" ? 0 : e.key === "End" ? enabled.length - 1 : (i + (next ? 1 : -1) + enabled.length) % enabled.length;
    onChange(enabled[j].value);
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  }

  return (
    <div className={`max-w-full overflow-x-auto overscroll-x-contain [scrollbar-width:none] ${className}`}>
      <div
        ref={ref}
        role="radiogroup"
        aria-label={label}
        onKeyDown={onKey}
        className="inline-flex min-w-max rounded-[8px] border border-rule p-0.5"
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={o.disabled}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(o.value)}
              className={`inline-flex items-center justify-center whitespace-nowrap rounded-[6px] px-3 transition-colors disabled:opacity-40 ${
                size === "sm" ? "h-7 text-[13px]" : "h-8 text-[14px]"
              } pointer-coarse:h-10 ${active ? "bg-ink/[.07] font-medium text-ink" : "text-muted hover:text-ink"}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Kept for existing call sites: same props, now rendered as a SegmentedControl. */
export const TextToggle = SegmentedControl;

/** Switch row: the whole row toggles; label (and hint) at the start, the switch at the end. */
export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between gap-6 py-2.5 text-start disabled:opacity-40"
    >
      <span className="min-w-0">
        <span className="block">{label}</span>
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors ${checked ? "bg-accent" : "bg-rule"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-bg shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-[inset-inline-start] ${
            checked ? "start-[18px]" : "start-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  dir,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  label: string;
  dir?: "ltr" | "rtl";
}) {
  return (
    <RSlider.Root
      className="relative flex h-8 w-full touch-none select-none items-center pointer-coarse:h-11"
      value={[value]}
      min={min}
      max={max}
      step={step}
      dir={dir}
      onValueChange={([v]) => onChange(v)}
      aria-label={label}
    >
      <RSlider.Track className="relative h-[3px] grow rounded-full bg-rule">
        <RSlider.Range className="absolute h-full rounded-full bg-ink" />
      </RSlider.Track>
      <RSlider.Thumb aria-label={label} className="block h-4 w-4 rounded-full border border-ink bg-bg pointer-coarse:h-5 pointer-coarse:w-5" />
    </RSlider.Root>
  );
}

export function Field({ label, children, id }: { label: ReactNode; children: ReactNode; id?: string }) {
  return (
    <div className="border-b border-rule py-4" id={id}>
      <div className="mb-2 text-[13px] text-muted">{label}</div>
      {children}
    </div>
  );
}

export function Select<T extends string | number>({
  value,
  onChange,
  options,
  label,
  className = "",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select
        aria-label={label}
        className="h-10 w-full cursor-pointer appearance-none rounded-[8px] border border-rule bg-transparent ps-3 pe-9 text-[15px] text-ink pointer-coarse:h-11"
        value={String(value)}
        onChange={(e) => {
          const o = options.find((x) => String(x.value) === e.target.value);
          if (o) onChange(o.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)} className="bg-bg text-ink">
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={16} strokeWidth={1.6} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
    </div>
  );
}
