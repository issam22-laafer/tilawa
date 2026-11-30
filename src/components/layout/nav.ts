import { BookOpen, BookOpenText, Bookmark, Clock, HandHeart, Headphones, type LucideIcon } from "lucide-react";
import { create } from "zustand";

export interface Section {
  key: string;
  to: string;
  label: string; // i18n key (full)
  short: string; // i18n key (tab bar)
  icon: LucideIcon;
  match: string[]; // route prefixes that belong to this section
  /** In the mobile tab bar (5 items max); the others live in the "More" menu. */
  tab: boolean;
}

/** Sections, shared by the desktop header and (where `tab`) the mobile tab bar. */
export const SECTIONS: Section[] = [
  { key: "quran", to: "/quran", label: "nav.quran", short: "nav.quran", icon: BookOpen, match: ["/quran", "/surah", "/juz", "/page", "/search"], tab: true },
  { key: "listen", to: "/listen", label: "nav.listen", short: "nav.listen", icon: Headphones, match: ["/listen"], tab: true },
  { key: "hadith", to: "/hadith", label: "nav.hadith", short: "nav.hadith", icon: BookOpenText, match: ["/hadith"], tab: false },
  { key: "prayer", to: "/prayer-times", label: "nav.prayer", short: "nav.prayerShort", icon: Clock, match: ["/prayer-times"], tab: true },
  { key: "adhkar", to: "/adhkar", label: "nav.adhkar", short: "nav.adhkar", icon: HandHeart, match: ["/adhkar", "/tasbih"], tab: true },
  { key: "library", to: "/library", label: "nav.library", short: "nav.libraryShort", icon: Bookmark, match: ["/library"], tab: true },
];

/** Section owning a path, by prefix ("/surah/2/255" → Quran). Home has none. */
export function activeSection(pathname: string): string | null {
  for (const s of SECTIONS) if (s.match.some((m) => pathname === m || pathname.startsWith(`${m}/`))) return s.key;
  return null;
}

export const isReaderPath = (pathname: string) => /^\/(surah|juz|page)\//.test(pathname);

/** Reading focus: the reader hides the mobile chrome while scrolling down. */
export const useChrome = create<{ hidden: boolean; set: (hidden: boolean) => void }>()((set) => ({
  hidden: false,
  set: (hidden) => set({ hidden }),
}));
