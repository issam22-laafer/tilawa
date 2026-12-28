import * as RSlider from "@radix-ui/react-slider";
import * as Popover from "@radix-ui/react-popover";
import { useEffect, useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, Minus, Plus, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { haptic } from "@/lib/haptics";
import { LISTBOX } from "./menuStyle";

/**
 * SegmentedControl (role="radiogroup"): a --surface-2 track, the selected segment raised on --surface
 * (dark: --surface-3).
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
  const wrapRef = useRef<HTMLDivElement>(null);
  const enabled = options.filter((o) => !o.disabled);
  // When the pill does not fit (phones, long French labels), the options become chips that wrap onto more
  // lines, so every option stays visible instead of hiding past the edge. The pill's natural width is
  // measured while it is a pill and re-measured whenever the labels change.
  const [wrap, setWrap] = useState(false);
  const natural = useRef(0);
  // The box's width can depend on the mode: beside a label that can shrink (the player's speed and sleep rows),
  // the chips' larger natural width wins it more of the row than the pill had. Comparing the pill's width with
  // that larger room unwrapped it, which shrank the room and wrapped it again — forever ("Maximum update depth
  // exceeded"). So on wrapping, note the pill's room, then the extra the chips get (once), and unwrap only when
  // the room the pill would have now really fits it.
  const pillRoom = useRef(0);
  const extra = useRef<number | null>(null);
  const labelsKey = options.map((o) => String(o.value) + (typeof o.label === "string" ? o.label : "")).join("|");
  useLayoutEffect(() => {
    setWrap(false);
    natural.current = 0;
    extra.current = null;
  }, [labelsKey]);
  useLayoutEffect(() => {
    const box = wrapRef.current;
    if (!box) return;
    const check = () => {
      const room = box.clientWidth;
      if (!room) return;
      if (!wrap) {
        if (ref.current) natural.current = ref.current.scrollWidth;
        if (natural.current > room + 1) {
          pillRoom.current = room;
          extra.current = null;
          setWrap(true);
        }
        return;
      }
      if (extra.current == null) {
        extra.current = Math.max(0, room - pillRoom.current);
        return;
      }
      if (natural.current + 1 < room - extra.current) setWrap(false);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(box);
    // The pill too: web fonts arriving late widen it after the first measure.
    if (!wrap && ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [wrap, labelsKey]);
  // Keep the selected segment visible when the control scrolls sideways (many views on a phone).
  // Only the control's own scroller moves (never the page), and only when it overflows.
  useEffect(() => {
    const wrap = ref.current?.parentElement;
    const btn = ref.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!wrap || !btn || wrap.scrollWidth <= wrap.clientWidth) return;
    const w = wrap.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    if (b.left < w.left) wrap.scrollLeft -= w.left - b.left + 8;
    else if (b.right > w.right) wrap.scrollLeft += b.right - w.right + 8;
  }, [value]);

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
    <div ref={wrapRef} className={`max-w-full ${wrap ? "" : "overflow-x-auto overscroll-x-contain [scrollbar-width:none]"} ${className}`}>
      <div
        ref={ref}
        role="radiogroup"
        aria-label={label}
        onKeyDown={onKey}
        data-wrap={wrap || undefined}
        className={
          wrap
            ? "flex flex-wrap gap-2"
            : `min-w-max gap-0.5 rounded-full border border-border-input p-[3px] ${stretch ? "flex w-full sm:inline-flex sm:w-auto" : "inline-flex"}`
        }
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
              className={`inline-flex items-center justify-center whitespace-nowrap rounded-full px-3.5 ${wrap ? `border ${active ? "border-transparent" : "border-border-input"}` : stretch ? "flex-1 sm:flex-none" : ""} disabled:opacity-40 ${
                size === "sm" ? "h-8 text-[14px] pointer-coarse:h-10" : "h-9 text-[15px] pointer-coarse:h-11"
              } ${active ? "bg-accent-tint font-semibold text-text" : "font-medium text-text-2 hover:text-text"}`}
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
      className="flex min-h-14 w-full items-center justify-between gap-6 py-2.5 text-start"
    >
      <span className="min-w-0">
        <span className="block text-text">{label}</span>
        {hint && <span className="block text-[14px] text-text-3">{hint}</span>}
      </span>
      <SwitchTrack checked={checked} />
    </button>
  );
}

/** The 52×32 switch track alone (for rows that own the role="switch"). On = accent track. */
export function SwitchTrack({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border ${checked ? "border-accent bg-accent" : "border-border-input"}`}
    >
      <span
        className={`absolute top-[2px] h-3.5 w-3.5 rounded-full transition-[inset-inline-start] duration-[var(--dur-fast)] ${
          checked ? "start-[18px] bg-bg" : "start-[2px] bg-border-input"
        }`}
      />
    </span>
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
      className="relative flex h-11 w-full touch-none select-none items-center"
      value={[value]}
      min={min}
      max={max}
      step={step}
      dir={dir}
      onValueChange={([v]) => onChange(v)}
      aria-label={label}
    >
      <RSlider.Track className="relative h-[3px] grow rounded-full bg-border-input">
        <RSlider.Range className="absolute h-full rounded-full bg-accent" />
      </RSlider.Track>
      <RSlider.Thumb aria-label={label} className="block h-4 w-4 rounded-full bg-accent ring-[3px] ring-bg" />
    </RSlider.Root>
  );
}

export function Field({ label, children, id }: { label: ReactNode; children: ReactNode; id?: string }) {
  return (
    <div className="border-b border-border py-4" id={id}>
      <div className="mb-2 text-[14px] font-medium text-text-2">{label}</div>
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

  const h = size === "sm" ? "h-9 text-[14px] ps-3 pe-9 pointer-coarse:h-11" : "h-12 text-[16px] ps-3.5 pe-10";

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
          className={`relative inline-flex w-full min-w-0 cursor-pointer items-center rounded-[var(--r-md)] border bg-surface text-start text-text hover:bg-surface-2 focus-visible:border-accent data-[state=open]:border-accent ${open ? "border-accent" : "border-border-input"} ${h} ${className}`}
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
          className={LISTBOX}
          style={{ width: "calc(var(--radix-popover-trigger-width) / var(--ui-zoom, 1))" }}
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
                className="h-10 w-full rounded-[var(--r-sm)] border border-border-input bg-surface ps-8 pe-2 text-[16px] text-text outline-none placeholder:text-text-3 focus:border-accent"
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
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--r-md)] px-3 py-1.5 text-[15px] ${
                    i === idx ? "bg-surface-2" : ""
                  } ${selected ? "font-medium text-accent" : "text-text"}`}
                >
                  <span className="min-w-0 flex-1">{o.label}</span>
                  {selected && <Check size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />}
                </li>
              );
            })}
            {list.length === 0 && <li className="px-3 py-3 text-[14px] text-text-3">—</li>}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/**
 * Stepper: [−] value [+], 44px buttons; the value is typeable; holding a button repeats every 120ms.
 * role="spinbutton" with min/max, arrow keys step.
 */
export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  format = String,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  label: string;
  format?: (v: number) => string;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(value);
  latest.current = value;
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const bump = (d: number) => {
    const next = clamp(latest.current + d);
    if (next !== latest.current) {
      latest.current = next;
      onChange(next);
    }
  };
  const hold = (d: number) => {
    bump(d);
    const repeat = (delay: number) => {
      timer.current = setTimeout(() => {
        bump(d);
        repeat(120);
      }, delay);
    };
    repeat(400);
  };
  const release = () => clearTimeout(timer.current);
  useEffect(() => release, []);
  const btn = "press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-md)] text-text hover:bg-surface-2 disabled:opacity-40";
  return (
    <div className="inline-flex items-center gap-1 rounded-[var(--r-md)] border border-border-input bg-surface p-0.5">
      <button
        type="button"
        className={btn}
        aria-label={t("common.decrease")}
        disabled={value <= min}
        onPointerDown={(e) => {
          e.preventDefault();
          hold(-step);
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), bump(-step))}
      >
        <Minus size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <input
        role="spinbutton"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        inputMode={min < 0 ? "text" : "numeric"}
        value={draft ?? format(value)}
        onFocus={() => setDraft(String(value))}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          const v = parseInt((draft ?? "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))), 10);
          if (!Number.isNaN(v)) onChange(clamp(v));
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") (e.preventDefault(), bump(step));
          else if (e.key === "ArrowDown") (e.preventDefault(), bump(-step));
          else if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        className="h-11 w-14 min-w-0 bg-transparent text-center text-[16px] font-medium tabular-nums text-text outline-none"
      />
      <button
        type="button"
        className={btn}
        aria-label={t("common.increase")}
        disabled={value >= max}
        onPointerDown={(e) => {
          e.preventDefault();
          hold(step);
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), bump(step))}
      >
        <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}

/** Checkbox row: a 22px box (accent fill + tick when checked), label beside it; the whole row toggles. */
export function Checkbox({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={`inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[6px] border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${
          checked ? "border-accent bg-accent text-on-accent" : "border-border-input bg-surface"
        }`}
      >
        {checked && <Check size={15} strokeWidth={2.5} />}
      </span>
      <span className="min-w-0">
        <span className="block text-text">{label}</span>
        {hint && <span className="block text-[14px] text-text-3">{hint}</span>}
      </span>
    </label>
  );
}

/** Radio list (iOS style): rows with a check mark on the end side for the chosen one. Arrow keys move. */
export function RadioList<T extends string | number>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; hint?: ReactNode; lang?: string }[];
  label: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  function onKey(e: KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const i = options.findIndex((o) => o.value === value);
    const j = (i + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
    onChange(options[j].value);
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  }
  return (
    <ul ref={ref} role="radiogroup" aria-label={label} onKeyDown={onKey} className="divide-y divide-border">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <li key={String(o.value)}>
            <button
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              lang={o.lang}
              onClick={() => onChange(o.value)}
              className="press flex min-h-14 w-full items-center gap-3 py-2 text-start"
            >
              <span className="min-w-0 flex-1">
                <span className={`block ${on ? "font-medium text-text" : "text-text"}`}>{o.label}</span>
                {o.hint && <span className="block text-[14px] text-text-3">{o.hint}</span>}
              </span>
              {on && <Check size={20} strokeWidth={2} className="shrink-0 text-accent" aria-hidden="true" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** A labelled text input, with a line of help or what is wrong with it. */
export function TextField({ label, support, error, inputClass = "", ...rest }: { label: ReactNode; support?: ReactNode; error?: ReactNode; inputClass?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const note = error || support;
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-medium text-text-2">
        {label}
      </label>
      <input id={id} className={`input mt-2 w-full text-[16px] ${inputClass}`} aria-invalid={error ? true : undefined} aria-describedby={note ? `${id}-note` : undefined} {...rest} />
      {note && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={`mt-2 text-[13px] ${error ? "text-danger" : "text-text-2"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
