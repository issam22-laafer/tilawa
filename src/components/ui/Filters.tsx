import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { ArrowDownUp, Check, ChevronDown, Plus } from "lucide-react";
import { SearchField } from "./SearchField";
import { MENU, MENU_ITEM } from "./menuStyle";
import { Button } from "./Button";

/**
 * The one filter section for every list page. Always in this order:
 *  1. view switch (SegmentedControl)
 *  2. search field
 *  3. one filter row: a single-choice chip group ("All" first) · dropdown filters (FilterMenu) ·
 *     on/off chips · actions (ChipAction) · the sort menu last (SortMenu)
 *  4. summary line with Reset, only while something is filtered (or a count with a page action)
 * Every control in the row is the same 36px pill, so all pages read the same.
 */
export function FilterBar({
  search,
  view,
  children,
  summary,
  className = "",
}: {
  search?: { value: string; onChange: (v: string) => void; label: string; placeholder?: string };
  view?: ReactNode;
  children?: ReactNode;
  summary?: { text: ReactNode; onReset?: () => void; action?: ReactNode } | null;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className={`mt-6 space-y-3 ${className}`}>
      {view}
      {search && <SearchField className="max-w-[560px]" value={search.value} onValueChange={search.onChange} label={search.label} placeholder={search.placeholder} />}
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      {summary && (
        <div className="flex min-h-9 flex-wrap items-center gap-x-2 text-[14px] text-text-2" aria-live="polite">
          <span>{summary.text}</span>
          {summary.onReset && (
            <Button variant="ghost" size="sm" onClick={summary.onReset}>
              {t("quran.reset")}
            </Button>
          )}
          {summary.action && <span className="ms-auto">{summary.action}</span>}
        </div>
      )}
    </div>
  );
}

/** The shared pill: every control in a filter row has this size and shape. */
const PILL =
  "press relative inline-flex h-9 max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[14px] after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']";
const PILL_IDLE = "border-border bg-surface text-text hover:bg-surface-2";
const PILL_ON = "border-transparent bg-accent-tint font-medium text-accent";

/** Sort: a pill with an up-down icon and the current order; a menu of radio items. Always last in the row. */
export function SortMenu<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const current = options.find((o) => o.value === value);
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button type="button" aria-label={`${label}: ${current?.label ?? ""}`} className={`${PILL} ${PILL_IDLE}`}>
          <ArrowDownUp size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{current?.label}</span>
        </button>
      </Menu.Trigger>
      <RadioMenu value={value} options={options} onChange={onChange} />
    </Menu.Root>
  );
}

/**
 * A filter with many values (riwayah, collection…): a pill "Riwayah: Warsh ▾" opening a menu of radio items.
 * Tinted like a selected chip while a value other than the default is chosen.
 */
export function FilterMenu<T extends string | number>({
  label,
  value,
  defaultValue,
  options,
  onChange,
}: {
  label: string;
  value: T;
  defaultValue: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (v: T) => void;
}) {
  const current = options.find((o) => o.value === value);
  const active = value !== defaultValue;
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button type="button" aria-label={`${label}: ${current?.label ?? ""}`} className={`${PILL} ${active ? PILL_ON : PILL_IDLE}`}>
          {active && <Check size={16} strokeWidth={2} className="-ms-0.5 shrink-0" aria-hidden="true" />}
          <span className="truncate">{active ? current?.label : label}</span>
          <ChevronDown size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
        </button>
      </Menu.Trigger>
      <RadioMenu value={value} options={options} onChange={onChange} />
    </Menu.Root>
  );
}

function RadioMenu<T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: string; count?: number }[]; onChange: (v: T) => void }) {
  return (
    <Menu.Portal>
      <Menu.Content align="start" sideOffset={6} collisionPadding={12} className={`${MENU} max-h-[min(360px,var(--radix-dropdown-menu-content-available-height))] overflow-y-auto`}>
        <Menu.RadioGroup value={String(value)} onValueChange={(v) => onChange(options.find((o) => String(o.value) === v)!.value)}>
          {options.map((o) => (
            <Menu.RadioItem key={String(o.value)} value={String(o.value)} className={MENU_ITEM}>
              <span className="min-w-0 flex-1">{o.label}</span>
              {o.count != null && <span className="text-[13px] tabular-nums !text-text-3">{o.count}</span>}
              <Menu.ItemIndicator>
                <Check size={18} strokeWidth={2} className="!text-accent" aria-hidden="true" />
              </Menu.ItemIndicator>
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Content>
    </Menu.Portal>
  );
}

/** A pill action in a filter row (e.g. "New collection"): same pill, a plus icon. */
export function ChipAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`${PILL} ${PILL_IDLE}`}>
      <Plus size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
      {children}
    </button>
  );
}
