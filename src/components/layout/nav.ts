import { BookOpen, BookOpenText, Bookmark, Clock, Compass, Download, EyeOff, HandHeart, Headphones, Home, Info, LayoutGrid, ListChecks, ListTodo, ScrollText, Settings, Sprout, Target, type LucideIcon } from "lucide-react";
import { DuaHands, Tasbih } from "@/components/ui/icons";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { create } from "zustand";
import { below, top } from "@/lib/backstack";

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
  { key: "quran", to: "/quran", label: "nav.quranFull", short: "nav.quran", icon: BookOpen, match: ["/quran", "/surah", "/mushaf", "/juz", "/search"] },
  { key: "listen", to: "/listen", label: "nav.listen", short: "nav.listen", icon: Headphones, match: ["/listen"] },
  { key: "hadith", to: "/hadith", label: "nav.hadithFull", short: "nav.hadith", icon: ScrollText, match: ["/hadith"] },
  { key: "prayer", to: "/prayer-times", label: "nav.prayer", short: "nav.prayerShort", icon: Clock, match: ["/prayer-times"] },
  { key: "adhkar", to: "/adhkar", label: "nav.adhkar", short: "nav.adhkar", icon: HandHeart, match: ["/adhkar", "/tasbih"] },
  { key: "duas", to: "/duas", label: "nav.duasFull", short: "nav.duas", icon: DuaHands, match: ["/duas"] },
  { key: "sunan", to: "/sunan", label: "nav.sunan", short: "nav.sunan", icon: Sprout, match: ["/sunan"] },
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
  { key: "mushaf", to: "/mushaf", label: "mushaf.title", icon: BookOpenText, group: "worship", section: "quran" },
  // Memorization: opens the reader where you left off, with the mode on and its panel open.
  { key: "memo", to: "/continue?memo=1", label: "memo.tile", icon: EyeOff, group: "worship", section: "adhkar" },
  { key: "tasbih", to: "/tasbih", label: "tasbih.title", icon: Tasbih, group: "worship", section: "adhkar" },
  { key: "qibla", to: "/prayer-times/qibla", label: "prayer.qibla", icon: Compass, group: "worship", section: "prayer" },
  { key: "prayerLog", to: "/prayer-times/log", label: "log.title", icon: ListChecks, group: "worship", section: "prayer" },
  { key: "habits", to: "/habits", label: "habits.title", icon: ListTodo, group: "worship", section: "green" },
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

// Six tabs: Home · Quran · Listen · Hadith · Prayer · More. Adhkar, the du'as, the sunnahs and Library live under More.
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
    match: ["/more", "/habits", "/settings", "/about", ...SECTIONS.filter((s) => !TAB_SECTIONS.includes(s.key)).flatMap((s) => s.match)],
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
/** The mushaf as a book of pages. */
export const isBookPath = (pathname: string) => /^\/mushaf(\/|$)/.test(pathname);
/** A surah that exists, or the book: on phones the reading bar takes the tab bar's place. */
export const hasReadingBar = (pathname: string) => /^\/surah\/([1-9]\d?|10\d|11[0-4])(\/|$)/.test(pathname) || isBookPath(pathname);

/** The screen above this one: where Back goes when it wasn't opened from anywhere in particular. */
export function parentOf(pathname: string): string {
  if (isReaderPath(pathname) || isBookPath(pathname)) return "/quran";
  if (pathname.startsWith("/juz/")) return "/quran?tab=juzs";
  if (pathname === "/tasbih") return "/adhkar";
  if (pathname === "/search" || isTabRoot(pathname)) return "/";
  if (["/library", "/habits", "/settings", "/about", "/adhkar", "/duas", "/sunan"].includes(pathname)) return "/more";
  const m = pathname.match(/^\/hadith\/([^/]+)\/(section\/[^/]+|[^/]+)$/);
  if (m) return `/hadith/${m[1]}`;
  return pathname.replace(/\/[^/]+$/, "") || "/";
}

const pathOf = (to: string) => to.split("?")[0];
/** Screens of one kind: from one to the next (another surah, the same one as a book, another juz) is not a step to undo. */
const kindOf = (path: string) => (isReaderPath(path) || isBookPath(path) ? "reading" : path.replace(/^(\/juz|\/adhkar|\/duas|\/sunan|\/hadith\/[^/]+\/section|\/hadith\/[^/]+)\/[^/]+$/, "$1/:one"));
/** Whether `path` is somewhere under `root`. */
const under = (path: string, root: string) => {
  for (let p = path; p !== "/"; ) if ((p = pathOf(parentOf(p))) === root) return true;
  return false;
};

/**
 * Where Back goes from the open screen: up the app, never through every address visited.
 *  Quran text        the list it was opened from (search, saved, a juz), or Home for the ayah of the day; otherwise the
 *                    list of surahs
 *  a sub-screen      the screen it was opened from; its section's own screen if it was reached from the navigation bar
 *  a main screen     Home
 * `steps`: that screen is still under this one, so it comes back as it was left.
 */
export function backTarget(pathname: string): { steps: number } | { to: string } | null {
  if (pathname === "/") return null;
  const root = isTabRoot(pathname);
  const kind = kindOf(pathname);
  const list = below();
  let fromBar = !!top()?.tab;
  let here = !!top()?.here;
  for (const [i, e] of list.entries()) {
    const path = pathOf(e.path);
    if (root) {
      if (path === "/") return { steps: i + 1 };
      continue;
    }
    if (fromBar) break;
    if (kindOf(path) !== kind && !under(path, pathname)) {
      // Reading always leads back to a list of the Quran, not to Home or whatever shortcut opened it.
      if (kind === "reading" && !here && isTabRoot(path) && path !== "/quran") break;
      return { steps: i + 1 };
    }
    fromBar = !!e.tab;
    here = !!e.here;
  }
  return { to: parentOf(pathname) };
}

/** The one Back of the phone layout, for the arrow in the bar and the swipe from the edge. */
export function useGoBack() {
  const navigate = useNavigate();
  return useCallback(() => {
    const { pathname, search } = window.location;
    const state = history.state as { sheet?: number; usr?: { tafsirPushed?: boolean } | null } | null;
    // A sheet or a tafsir over the screen closes first.
    if (state?.sheet != null || state?.usr?.tafsirPushed) return navigate(-1);
    if (new URLSearchParams(search).has("tafsir")) return navigate(pathname, { replace: true, state: { keepScroll: true } });
    const target = backTarget(pathname);
    if (!target) return;
    if ("steps" in target) navigate(-target.steps);
    else navigate(target.to, { replace: true, state: { restorePath: true, up: true } });
  }, [navigate]);
}

/**
 * What a page gives the phone app bar: the reader's subtitle (juz and page) and what a tap on its title opens,
 * how many blocks of actions it put there (AppBarActions), and whether it has the whole screen (the bars step aside:
 * the mushaf book).
 */
export const useChrome = create<{ sub: string; setSub: (sub: string) => void; onTitle: (() => void) | null; actions: number; full: boolean }>()((set) => ({
  sub: "",
  setSub: (sub) => set({ sub }),
  onTitle: null,
  actions: 0,
  full: false,
}));
