import { useState } from "react";

const LATIN = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** A small whole number between two bounds: typed freely, and taken (put within the bounds) on Enter or when the field is left. */
export function NumberField({ value, min, max, onChange, className = "", id }: { value: number; min: number; max: number; onChange: (v: number) => void; className?: string; id?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const take = () => {
    if (draft === null) return;
    setDraft(null);
    const v = parseInt(LATIN(draft), 10);
    if (Number.isNaN(v)) return;
    const next = Math.max(min, Math.min(max, v));
    if (next !== value) onChange(next);
  };
  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      enterKeyHint="done"
      value={draft ?? value}
      className={`input w-20 !px-2 text-center tabular-nums ${className}`}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value.replace(/[^0-9٠-٩]/g, "").slice(0, 4))}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      onBlur={take}
    />
  );
}
