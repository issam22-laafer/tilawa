/**
 * Section tabs (Quran: surahs/juz/saved, Library): the preview's Amiri 24px labels; inactive muted, hover ink,
 * active ink with a 2px accent underline. Radix Tabs gives role="tablist" and arrow keys; the value lives in ?tab=.
 * Choosing an option (theme, filter) is a SegmentedControl, never these.
 */
export const TAB_LIST = "tab-scroller flex gap-x-7 overflow-x-auto border-b border-border";
export const TAB =
  "-mb-px inline-flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent font-display text-[24px] font-bold text-text-2 hover:text-text data-[state=active]:border-accent data-[state=active]:text-text";
