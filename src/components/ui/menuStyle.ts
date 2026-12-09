/** Dropdown menus and popovers: a floating surface (--r-md, --shadow-1), 44px items inside a 4px inset. */
export const MENU = "z-50 max-h-[min(70vh,var(--radix-dropdown-menu-content-available-height,70vh))] min-w-56 overflow-y-auto rounded-[var(--r-md)] border border-border bg-surface p-1 shadow-1";
export const MENU_ITEM =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--r-sm)] px-3 text-[15px] text-text outline-none data-[highlighted]:bg-surface-2 data-[disabled]:opacity-40 [&_svg]:text-text-2";
export const MENU_ITEM_DANGER = `${MENU_ITEM} !text-danger [&_svg]:!text-danger`;
export const MENU_SEPARATOR = "my-1 h-px bg-border";
export const POPOVER = "z-50 rounded-[var(--r-lg)] border border-border bg-surface p-4 shadow-1";
