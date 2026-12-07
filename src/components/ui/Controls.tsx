import * as RSlider from "@radix-ui/react-slider";
import * as Popover from "@radix-ui/react-popover";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { haptic } from "@/lib/haptics";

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
  stretch = false,
}: {
  value: T;
  options: { value: T; label: ReactNode; disabled?: boolean }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
  /** Fill the row on phones (<640px), equal-width items; natural width from sm up. */
  stretch?: boolean;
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
        className={`min-w-max rounded-full bg-surface-2 p-1 ${stretch ? "flex w-full sm:inline-flex sm:w-auto" : "inline-flex"}`}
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
              className={`inline-flex items-center justify-center whitespace-nowrap rounded-full px-3.5 transition-colors ${stretch ? "flex-1 sm:flex-none" : ""} disabled:opacity-40 ${
                size === "sm" ? "h-7 text-[13px]" : "h-8 text-[14px]"
              } pointer-coarse:h-10 ${active ? "bg-surface font-semibold text-accent shadow-[0_1px_3px_rgb(0_0_0/0.14)]" : "text-muted hover:text-ink"}`}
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
      onClick={() => {
        haptic("light");
        onChange(!checked);
      }}
      className="flex min-h-12 w-full items-center justify-between gap-6 py-2.5 text-start"
    >
      <span className="min-w-0">
        <span className="block">{label}</span>
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border transition-colors ${checked ? "border-accent bg-accent" : "border-line bg-transparent"}`}
      >
        <span
          className={`absolute top-[1px] h-5 w-5 rounded-full transition-[inset-inline-start] ${
            checked ? "start-[17px] bg-on-accent" : "start-[1px] bg-muted"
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
      <RSlider.Track className="relative h-[3px] grow rounded-full bg-line">
        <RSlider.Range className="absolute h-full rounded-full bg-accent" />
      </RSlider.Track>
      <RSlider.Thumb aria-label={label} className="block h-4 w-4 rounded-full bg-accent ring-2 ring-bg pointer-coarse:h-5 pointer-coarse:w-5" />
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

const DIGITS = "٠١٢٣٤٥٦٧٨٩";
const norm = (x: string) => normalizeArabic(x.replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d))));

/**
 * Select: a styled listbox in place of the native <select>, whose open list the OS draws and we can't style.
 * Trigger matches the site's bordered fields; the list is a `.surface` popover with the selected item in accent.
 * Keyboard: ↑/↓/Home/End move, Enter/Space choose, Esc closes, typing jumps (or filters, for long lists).
 */
export function Select<T extends string | number>({
  value,
  onChange,
  options,
  label,
  className = "",
  size = "md",
  searchable,
  searchLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
  className?: string;
  size?: "sm" | "md";
  /** Show a filter field in the list; defaults to on for lists longer than 12. */
  searchable?: boolean;
  searchLabel?: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();
  const current = options.find((o) => o.value === value);
  const canSearch = searchable ?? options.length > 12;
  const nq = norm(q);
  const list = nq ? options.filter((o) => norm(o.label).includes(nq)) : options;
  const idx = Math.min(active, Math.max(0, list.length - 1));

  const show = (o: boolean) => {
    setOpen(o);
    if (o) {
      setQ("");
      setActive(Math.max(0, options.findIndex((x) => x.value === value)));
    }
  };
  const choose = (o: { value: T } | undefined) => {
    if (!o) return;
    onChange(o.value);
    setOpen(false);
  };
  const move = (i: number) => {
    const next = Math.max(0, Math.min(list.length - 1, i));
    setActive(next);
    listRef.current?.querySelector<HTMLElement>(`[data-i="${next}"]`)?.scrollIntoView({ block: "nearest" });
  };
  // Bring the selected item into view when the list opens.
  useEffect(() => {
    if (!open) return;
    const r = requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-i="${idx}"]`)?.scrollIntoView({ block: "center" }));
    return () => cancelAnimationFrame(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onListKey = (e: KeyboardEvent) => {
    const page = 8;
    if (e.key === "ArrowDown") move(idx + 1);
    else if (e.key === "ArrowUp") move(idx - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(list.length - 1);
    else if (e.key === "PageDown") move(idx + page);
    else if (e.key === "PageUp") move(idx - page);
    else if (e.key === "Enter" || (e.key === " " && !canSearch)) choose(list[idx]);
    else if (e.key === "Tab") setOpen(false);
    else if (!canSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Type-ahead: jump to the first item starting with what was typed in the last second.
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 1000 ? typed.current.text : "") + e.key, at: now };
      const t = norm(typed.current.text);
      const hit = list.findIndex((o) => norm(o.label).startsWith(t));
      if (hit >= 0) move(hit);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const h = size === "sm" ? "h-8 text-[13px] ps-2.5 pe-8" : "h-10 text-[15px] ps-3 pe-9 pointer-coarse:h-11";

  return (
    <Popover.Root open={open} onOpenChange={show}>
      <Popover.Trigger asChild>
        <button
          type="button"
          role="combobox"
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          onKeyDown={(e) => {
            if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault();
              show(true);
            }
          }}
          className={`relative inline-flex w-full min-w-0 cursor-pointer items-center rounded-[8px] border bg-transparent text-start text-ink transition-colors hover:border-ink/40 focus-visible:border-accent data-[state=open]:border-accent ${open ? "border-accent" : "border-line"} ${h} ${className}`}
        >
          <span className="truncate">{current?.label ?? "—"}</span>
          <ChevronDown
            size={16}
            strokeWidth={1.6}
            className={`pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-muted transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          collisionPadding={12}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (canSearch ? searchRef.current : listRef.current)?.focus();
          }}
          className="surface z-[60] flex max-h-[min(360px,var(--radix-popover-content-available-height))] min-w-[12rem] flex-col overflow-hidden p-1"
          style={{ width: "var(--radix-popover-trigger-width)" }}
        >
          {canSearch && (
            <div className="relative mb-1 shrink-0">
              <Search size={15} strokeWidth={1.6} className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                ref={searchRef}
                type="text"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onListKey}
                role="combobox"
                aria-label={searchLabel ?? label}
                aria-controls={`${id}-list`}
                aria-expanded="true"
                aria-activedescendant={list.length ? `${id}-${idx}` : undefined}
                autoComplete="off"
                placeholder={t("nav.search")}
                className="h-9 w-full rounded-[6px] border border-line bg-transparent ps-8 pe-2 text-[14px] text-ink outline-none placeholder:text-faint focus:border-accent"
              />
            </div>
          )}
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
            tabIndex={canSearch ? -1 : 0}
            aria-activedescendant={!canSearch && list.length ? `${id}-${idx}` : undefined}
            onKeyDown={canSearch ? undefined : onListKey}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
          >
            {list.map((o, i) => {
              const selected = o.value === value;
              return (
                <li
                  key={String(o.value)}
                  id={`${id}-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={selected}
                  onPointerMove={() => i !== idx && setActive(i)}
                  onClick={() => choose(o)}
                  className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[14px] pointer-coarse:min-h-11 ${
                    i === idx ? "bg-ink/[.06]" : ""
                  } ${selected ? "tint font-semibold" : "text-ink"}`}
                >
                  <span className="min-w-0 flex-1">{o.label}</span>
                  {selected && <Check size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />}
                </li>
              );
            })}
            {list.length === 0 && <li className="px-2.5 py-3 text-[14px] text-muted">—</li>}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
