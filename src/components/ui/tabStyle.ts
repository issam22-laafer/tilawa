/**
 * Underline tabs (views of one page, e.g. Library): 44px, active = text + a 2px accent underline. The row
 * scrolls sideways with a fade when it doesn't fit. Choosing a value is a SegmentedControl or Chip, never these.
 */
export const TAB_LIST = "tab-scroller flex gap-x-6 overflow-x-auto border-b border-border";
export const TAB =
  "-mb-px inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent text-[15px] font-medium text-text-2 hover:text-text data-[state=active]:border-accent data-[state=active]:font-semibold data-[state=active]:text-text";
