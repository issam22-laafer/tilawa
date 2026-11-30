import * as RSlider from "@radix-ui/react-slider";
import type { ReactNode } from "react";

/** Text toggles: "الكل · مكية · مدنية". Active = ink + accent underline; others muted. */
export function TextToggle<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className = "",
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 ${className}`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`min-h-6 min-w-6 border-b py-0.5 text-center ${active ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-baseline justify-between gap-6 py-3">
      <span>
        <span className="block">{label}</span>
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          aria-hidden="true"
          className={`text-[14px] ${checked ? "text-accent" : "text-muted"} peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[var(--accent)]`}
        >
          {checked ? "●" : "○"}
        </span>
      </span>
    </label>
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
      className="relative flex h-6 w-full touch-none select-none items-center"
      value={[value]}
      min={min}
      max={max}
      step={step}
      dir={dir}
      onValueChange={([v]) => onChange(v)}
      aria-label={label}
    >
      <RSlider.Track className="relative h-px grow bg-rule">
        <RSlider.Range className="absolute h-px bg-ink" />
      </RSlider.Track>
      <RSlider.Thumb
        aria-label={label}
        className="block h-3.5 w-3.5 rounded-full border border-ink bg-bg focus-visible:outline-2"
      />
    </RSlider.Root>
  );
}

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="border-b border-rule py-4">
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
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <select
      aria-label={label}
      className="field cursor-pointer appearance-none bg-transparent pe-6"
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
  );
}
