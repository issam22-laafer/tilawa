/**
 * Floating panels, one style for all of them (sheets and dialogs live in Sheet.tsx):
 *  menus, popovers, select lists  --r-lg, hairline, surface, --shadow-1, .float-panel motion
 *  items inside (4px inset)        --r-md (outer radius minus the inset), 44px tall
 *  tooltips                        --r-sm, inverted (ink on paper)
 */
const FLOAT = "float-panel rounded-[var(--r-lg)] border border-border bg-surface shadow-1";
export const MENU = `${FLOAT} z-50 max-h-[min(70vh,var(--radix-dropdown-menu-content-available-height,70vh))] min-w-56 overflow-y-auto p-1`;
export const MENU_ITEM =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--r-md)] px-3 text-[15px] text-text outline-none data-[highlighted]:bg-surface-2 data-[disabled]:opacity-40 [&_svg]:text-text-2";
export const MENU_ITEM_DANGER = `${MENU_ITEM} !text-danger [&_svg]:!text-danger`;
export const MENU_SEPARATOR = "my-1 h-px bg-border";
export const POPOVER = `${FLOAT} z-50 max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-4`;
/** A select's option list: the menu panel, sized to its trigger. */
export const LISTBOX = `${FLOAT} z-[60] flex max-h-[min(360px,var(--radix-popover-content-available-height))] min-w-[12rem] flex-col overflow-hidden p-1`;
export const TOOLTIP = "float-panel z-[60] rounded-[var(--r-sm)] bg-text px-2 py-1 text-[13px] text-bg";
