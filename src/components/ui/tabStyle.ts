/**
 * Page tabs (switch between views of one page, e.g. Quran: surahs/juz/saved, Library): one row with a
 * hairline, UI font, active = ink + 2px accent underline. The row scrolls sideways with a fade when it
 * doesn't fit. Choosing a value (theme, filter) is a SegmentedControl or Chip, never these.
 */
export const TAB_LIST = "tab-scroller flex gap-x-6 overflow-x-auto border-b border-rule";
export const TAB =
  "-mb-px inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent text-[16px] font-medium text-muted hover:text-ink data-[state=active]:border-accent data-[state=active]:font-semibold data-[state=active]:text-ink";
