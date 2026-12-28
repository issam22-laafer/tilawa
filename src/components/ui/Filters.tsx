import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import * as Menu from "./dropdown";
import { ArrowDownUp, Check, ChevronDown, Plus } from "lucide-react";
import { SearchField } from "./SearchField";
import { MENU, MENU_ITEM } from "./menuStyle";
import { Button } from "./Button";

/**
 * The one filter section for every list page, in two aligned bands:
 *  1. with a view switch (section tabs, segmented control, select): the view at the start and the search at
 *     the end, on one ruled line on desktop (stacked on phones);
 *  2. the filter row: the search first when there is no view, then single-choice groups, dropdown filters
 *     (FilterMenu), on/off chips, actions (ChipAction), the sort menu (SortMenu), and the summary at the end
 *     (count · Reset · a page action).
 * Every control in the row is the same 36px pill, so all pages read the same.
 */
export function FilterBar({
  search,
  view,
  children,
  summary,
  className = "",
}: {
  search?: { value: string; onChange: (v: string) => void; label: string; placeholder?: string; onFocus?: () => void; onRecite?: () => void };
  view?: ReactNode;
  children?: ReactNode;
  summary?: { text: ReactNode; onReset?: () => void; action?: ReactNode } | null;
  className?: string;
}) {
  const { t } = useTranslation();
  const field = (cls: string) =>
    search && <SearchField className={cls} value={search.value} onValueChange={search.onChange} label={search.label} placeholder={search.placeholder} onFocus={search.onFocus} onRecite={search.onRecite} />;
  const rowSearch = !view && search;
  return (
    <div className={`mt-5 md:mt-8 ${className}`}>
      {view && (
        // Tabs carry their own rule; on desktop it runs under the search too.
        <div className="mb-4 md:flex md:items-center md:justify-between md:gap-8 md:has-[[role=tablist]]:border-b md:has-[[role=tablist]]:border-border md:[&_[role=tablist]]:border-b-0">
          <div className="min-w-0 md:flex-1">{view}</div>
          {field("mt-4 md:mt-0 md:w-[300px] md:shrink-0 lg:w-[340px]")}
        </div>
      )}
      {(rowSearch || children || summary) && (
        // Phones: search full width, the filters on one line that scrolls sideways, then the summary line.
        // From md the filter strip dissolves (display: contents) into one wrapping row with the summary at its end.
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-x-2">
          {rowSearch && field("md:me-2 md:w-[300px] lg:w-[340px]")}
          {children && (
            // max-w-none: inside the scrolling strip a control keeps its natural width (a SegmentedControl would
            // otherwise measure the strip as its room and wrap into chips, pushing the sort menu out of view).
            <div className="tab-scroller flex items-center gap-2 max-md:-mx-[var(--page-pad)] max-md:overflow-x-auto max-md:px-[var(--page-pad)] md:contents [&>*]:shrink-0 max-md:[&>*]:max-w-none">{children}</div>
          )}
          {summary && (
            <div className="flex min-h-9 flex-wrap items-center gap-x-1 text-[14px] text-text-2 md:ms-auto" aria-live="polite">
              <span>{summary.text}</span>
              {summary.onReset && (
                <Button variant="ghost" size="sm" onClick={summary.onReset}>
                  {t("quran.reset")}
                </Button>
              )}
              {summary.action && <span className="ms-auto md:ms-2">{summary.action}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** The shared pill: every control in a filter row has this size and shape. */
const PILL =
  "press relative inline-flex h-9 max-w-full shrink-0 items-center gap-1.5 pointer-coarse:h-11 whitespace-nowrap rounded-full border px-3.5 text-[14px] after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']";
const PILL_IDLE = "border-border-input text-text-2 hover:border-accent hover:bg-accent-tint hover:text-on-tint";
const PILL_ON = "border-border-input bg-accent-tint font-semibold text-text";

/** Sort: a pill with an up-down icon and the current order; a menu of radio items. Always last in the row. */
export function SortMenu<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const current = options.find((o) => o.value === value);
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        {/* Sort: the same outlined pill as the other filters, so it reads as a control. */}
        <button
          type="button"
          aria-label={`${label}: ${current?.label ?? ""}`}
          className={`${PILL} ${PILL_IDLE}`}
        >
          <ArrowDownUp size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{current?.label}</span>
          {/* Narrow phones: the row fits without it. */}
          <ChevronDown size={16} strokeWidth={1.5} className="shrink-0 max-[399px]:hidden" aria-hidden="true" />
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
      <Menu.Content align="start" sideOffset={6} collisionPadding={12} className={`${MENU} max-h-[min(360px,calc(var(--radix-dropdown-menu-content-available-height)/var(--ui-zoom,1)))] overflow-y-auto`}>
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
