import { BookOpen, BookOpenText, Clock, Headphones, Home, LayoutGrid, type LucideIcon } from "lucide-react";
import { create } from "zustand";

/** The phone tab bar: each tab owns a set of route prefixes and keeps its own last screen. */
export interface Tab {
  key: string;
  root: string;
  label: string; // i18n key
  icon: LucideIcon;
  match: string[];
}

export const TABS: Tab[] = [
  { key: "home", root: "/", label: "nav.home", icon: Home, match: [] },
  { key: "quran", root: "/quran", label: "nav.quran", icon: BookOpen, match: ["/quran", "/surah", "/juz", "/page", "/search"] },
  { key: "hadith", root: "/hadith", label: "nav.hadith", icon: BookOpenText, match: ["/hadith"] },
  { key: "listen", root: "/listen", label: "nav.listen", icon: Headphones, match: ["/listen"] },
  { key: "prayer", root: "/prayer-times", label: "mobile.prayer", icon: Clock, match: ["/prayer-times"] },
  { key: "more", root: "/more", label: "nav.more", icon: LayoutGrid, match: ["/more", "/adhkar", "/tasbih", "/library", "/settings", "/about"] },
];

const starts = (path: string, m: string) => path === m || path.startsWith(`${m}/`);
export function tabOf(pathname: string): Tab {
  return TABS.find((t) => t.match.some((m) => starts(pathname, m))) ?? TABS[0];
}
export const isTabRoot = (pathname: string) => TABS.some((t) => t.root === pathname);

/** Full-screen task screens: no tab bar (reader, hadith reader, tasbih focus mode). */
export const isFocusScreen = (pathname: string) => /^\/(surah|juz|page)\//.test(pathname) || /^\/hadith\/[^/]+\/section\//.test(pathname) || pathname === "/tasbih";
export const isReaderScreen = (pathname: string) => /^\/(surah|juz|page)\//.test(pathname);

/** Where "back" goes when there is no in-app history (a deep link opened in a fresh tab). */
export function parentOf(pathname: string): string {
  if (/^\/(surah|juz|page)\//.test(pathname)) return "/quran";
  if (pathname === "/tasbih") return "/adhkar";
  if (["/library", "/settings", "/about", "/adhkar"].includes(pathname)) return "/more";
  const m = pathname.match(/^\/hadith\/([^/]+)\/(section\/[^/]+|[^/]+)$/);
  if (m) return `/hadith/${m[1]}`;
  const cut = pathname.replace(/\/[^/]+$/, "");
  return cut || tabOf(pathname).root;
}

/** Identity of a screen for transitions: the reader is one screen whatever ayah is in the URL. */
export function screenId(pathname: string) {
  const r = pathname.match(/^\/(surah|juz|page)\/([^/]+)/);
  return r ? `/${r[1]}/${r[2]}` : pathname;
}

interface TabMemory {
  /** Tab the user is in (highlighted in the tab bar). */
  current: string;
  /** Last path (with query) visited in each tab, for this browser session. */
  last: Record<string, string>;
  set: (tab: string, path: string) => void;
}
const saved = JSON.parse(sessionStorage.getItem("tab-memory") || "{}") as { current?: string; last?: Record<string, string> };
export const useTabMemory = create<TabMemory>()((set) => ({
  current: saved.current ?? "",
  last: saved.last ?? {},
  set: (tab, path) =>
    set((s) => {
      const last = { ...s.last, [tab]: path };
      sessionStorage.setItem("tab-memory", JSON.stringify({ current: tab, last }));
      return { current: tab, last };
    }),
}));
