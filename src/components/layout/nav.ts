import { BookOpen, Bookmark, Clock, Compass, Download, EyeOff, HandHeart, Headphones, Home, Info, LayoutGrid, ListChecks, ScrollText, Settings, Target, type LucideIcon } from "lucide-react";
import { Tasbih } from "@/components/ui/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { create } from "zustand";

/**
 * The one navigation config. Desktop header, phone tab bar, footer, More page, Ctrl K palette and
 * the manifest shortcuts (vite.config.js) all follow this order and these labels.
 */
export interface Section {
  key: string;
  to: string;
  label: string; // i18n key (full: page title, wide header)
  short: string; // i18n key (tab bar, narrow header)
  icon: LucideIcon;
  match: string[]; // route prefixes that belong to this section
}

export const SECTIONS: Section[] = [
  { key: "quran", to: "/quran", label: "nav.quranFull", short: "nav.quran", icon: BookOpen, match: ["/quran", "/surah", "/juz", "/search"] },
  { key: "listen", to: "/listen", label: "nav.listen", short: "nav.listen", icon: Headphones, match: ["/listen"] },
  { key: "hadith", to: "/hadith", label: "nav.hadithFull", short: "nav.hadith", icon: ScrollText, match: ["/hadith"] },
  { key: "prayer", to: "/prayer-times", label: "nav.prayer", short: "nav.prayerShort", icon: Clock, match: ["/prayer-times"] },
  { key: "adhkar", to: "/adhkar", label: "nav.adhkar", short: "nav.adhkar", icon: HandHeart, match: ["/adhkar", "/tasbih"] },
  { key: "library", to: "/library", label: "nav.library", short: "nav.libraryShort", icon: Bookmark, match: ["/library"] },
];

/** Secondary destinations: the desktop "More" menu and the lower groups of the phone More page. */
export interface Extra {
  key: string;
  to: string;
  label: string;
  icon: LucideIcon;
  group: "worship" | "library" | "app";
  /** Hue it takes (data-section): the section it belongs to, or neutral for app pages. */
  section: string;
}
export const EXTRAS: Extra[] = [
  // Memorization: opens the reader where you left off, with the mode on and its panel open.
  { key: "memo", to: "/continue?memo=1", label: "memo.tile", icon: EyeOff, group: "worship", section: "adhkar" },
  { key: "tasbih", to: "/tasbih", label: "tasbih.title", icon: Tasbih, group: "worship", section: "adhkar" },
  { key: "qibla", to: "/prayer-times/qibla", label: "prayer.qibla", icon: Compass, group: "worship", section: "prayer" },
  { key: "prayerLog", to: "/prayer-times/log", label: "log.title", icon: ListChecks, group: "worship", section: "prayer" },
  { key: "khatma", to: "/library?tab=khatma", label: "library.khatma", icon: Target, group: "worship", section: "library" },
  { key: "downloads", to: "/settings/offline", label: "mobile.downloads", icon: Download, group: "library", section: "neutral" },
  { key: "settings", to: "/settings", label: "nav.settings", icon: Settings, group: "app", section: "neutral" },
  { key: "about", to: "/about", label: "mobile.about", icon: Info, group: "app", section: "neutral" },
];

export interface Tab {
  key: string;
  root: string;
  label: string; // i18n key
  icon: LucideIcon;
  match: string[];
}

// Six tabs: Home · Quran · Listen · Hadith · Prayer · More. Adhkar and Library live under More.
const TAB_SECTIONS = ["quran", "listen", "hadith", "prayer"];
const section = (key: string) => SECTIONS.find((s) => s.key === key)!;

/** Phone tab bar (six). Sections without a tab, and every settings-like page, live under More. */
export const TABS: Tab[] = [
  { key: "home", root: "/", label: "nav.home", icon: Home, match: [] },
  ...TAB_SECTIONS.map((k) => ({ key: k, root: section(k).to, label: section(k).short, icon: section(k).icon, match: section(k).match })),
  {
    key: "more",
    root: "/more",
    label: "nav.more",
    icon: LayoutGrid,
    match: ["/more", "/settings", "/about", ...SECTIONS.filter((s) => !TAB_SECTIONS.includes(s.key)).flatMap((s) => s.match)],
  },
];

const starts = (path: string, m: string) => path === m || path.startsWith(`${m}/`);

/** The tab a URL belongs to — purely from the pathname. Unknown paths (404) belong to none. */
export function tabOf(pathname: string): Tab | null {
  if (pathname === "/") return TABS[0];
  return TABS.find((t) => t.match.some((m) => starts(pathname, m))) ?? null;
}

/** Section owning a path, by prefix ("/surah/2/255" → Quran). Home and 404 have none. */
export function activeSection(pathname: string): string | null {
  return SECTIONS.find((s) => s.match.some((m) => starts(pathname, m)))?.key ?? null;
}

export const isTabRoot = (pathname: string) => TABS.some((t) => t.root === pathname);
export const isReaderPath = (pathname: string) => pathname.startsWith("/surah/");
/** A surah that exists: on phones its reading bar takes the tab bar's place. */
export const hasReadingBar = (pathname: string) => /^\/surah\/([1-9]\d?|10\d|11[0-4])(\/|$)/.test(pathname);

/** Where "back" goes when there is no in-app history (a deep link opened in a fresh tab). */
export function parentOf(pathname: string): string {
  if (isReaderPath(pathname)) return "/quran";
  if (pathname.startsWith("/juz/")) return "/quran?tab=juzs";
  if (pathname === "/tasbih") return "/adhkar";
  if (pathname === "/search") return "/";
  if (["/library", "/settings", "/about", "/adhkar"].includes(pathname)) return "/more";
  const m = pathname.match(/^\/hadith\/([^/]+)\/(section\/[^/]+|[^/]+)$/);
  if (m) return `/hadith/${m[1]}`;
  return pathname.replace(/\/[^/]+$/, "") || "/";
}

/**
 * The app's one back rule: the previous history entry if it is inside the app, otherwise the
 * screen's parent (replacing the current entry, so Back never leaves the app from a deep link).
 */
export function useGoBack() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return () => {
    const idx = (history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(parentOf(pathname), { replace: true });
  };
}

/**
 * What a page gives the phone app bar: the reader's subtitle (juz and page) and what a tap on its title opens,
 * and how many blocks of actions it put there (AppBarActions).
 */
export const useChrome = create<{ sub: string; setSub: (sub: string) => void; onTitle: (() => void) | null; actions: number }>()((set) => ({
  sub: "",
  setSub: (sub) => set({ sub }),
  onTitle: null,
  actions: 0,
}));
