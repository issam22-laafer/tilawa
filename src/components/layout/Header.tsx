import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { ChevronDown, Moon, Search, Settings, Smartphone, Sun } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useUi } from "@/components/ui/uiStore";
import { isDarkTheme, useSettings, type Lang } from "@/features/settings/store";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { MENU, MENU_ITEM, MENU_SEPARATOR } from "@/components/ui/menuStyle";
import { activeSection, EXTRAS, SECTIONS } from "./nav";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

const QuickSettings = lazy(() => import("./QuickSettings").then((m) => ({ default: m.QuickSettings })));

function ThemeToggle() {
  const { t } = useTranslation();
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const dark = isDarkTheme(theme);
  return (
    <IconButton label={dark ? t("nav.toLight") : t("nav.toDark")} onClick={() => setTheme(dark ? "light" : "dark")}>
      {dark ? <Sun {...ICON} /> : <Moon {...ICON} />}
    </IconButton>
  );
}

/** Looks like an input: magnifier, "ابحث", and the shortcut hint. Opens the palette. */
function SearchPill() {
  const { t } = useTranslation();
  const openPalette = useUi((s) => s.openPalette);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <button
      type="button"
      onClick={() => openPalette()}
      aria-label={t("nav.search")}
      aria-keyshortcuts="Control+K Meta+K"
      className="flex h-9 w-44 items-center gap-2 rounded-[8px] border border-line px-3 text-[14px] text-muted transition-colors hover:bg-ink/[.06] hover:text-ink xl:w-60"
    >
      <Search size={16} strokeWidth={1.6} aria-hidden="true" />
      <span className="flex-1 text-start">{t("nav.search")}</span>
      <kbd className="rounded-[4px] border border-rule px-1.5 font-ui text-[12px] text-muted" dir="ltr">
        {mac ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}

/** Desktop "المزيد" menu: the secondary destinations from the nav config, plus install. */
function MoreMenu({ active }: { active: boolean }) {
  const { t } = useTranslation();
  const installed = usePwa((s) => s.installed);
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger
        className={`relative flex h-14 items-center gap-1 whitespace-nowrap px-1.5 lg:px-2 ${active ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
      >
        {t("nav.more")}
        <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
        {active && <span className="absolute inset-x-2 bottom-2 h-0.5 rounded-full bg-accent" aria-hidden="true" />}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="start" sideOffset={4} collisionPadding={12} className={MENU}>
          {EXTRAS.map((x, i) => (
            <div key={x.key}>
              {i > 0 && EXTRAS[i - 1].group !== x.group && <Dropdown.Separator className={MENU_SEPARATOR} />}
              <Dropdown.Item asChild className={MENU_ITEM}>
                <Link to={x.to} data-section={x.section}>
                  <x.icon size={18} strokeWidth={1.6} className="text-accent" aria-hidden="true" />
                  {t(x.label)}
                </Link>
              </Dropdown.Item>
            </div>
          ))}
          {!installed && (
            <Dropdown.Item className={MENU_ITEM} onSelect={startInstall}>
              <Smartphone size={18} strokeWidth={1.6} className="text-muted" aria-hidden="true" />
              {t("pwa.install")}
            </Dropdown.Item>
          )}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

/**
 * The header fits whatever room it has, in every language and beside the tafsir split view:
 * 0 = full labels + search box, 1 = short labels + search box, 2 = short labels + search icon.
 * It steps down only while the nav actually overflows, and starts again from 0 when the room or the
 * language changes, so the nav never runs under the search box.
 */
function useFit() {
  const row = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const lang = useSettings((s) => s.lang);
  const [fit, setFit] = useState(0);
  const [room, setRoom] = useState(0);
  const [fonts, setFonts] = useState(0);
  const last = useRef("");

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setRoom(Math.round(e.contentRect.width)));
    ro.observe(row.current!);
    // Web fonts change label widths after the first measure.
    void document.fonts?.ready.then(() => setFonts(1));
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const key = `${room}|${lang}|${fonts}`;
    if (last.current !== key) {
      last.current = key;
      if (fit !== 0) return setFit(0);
    }
    const el = nav.current;
    if (el && fit < 2 && el.scrollWidth > el.clientWidth + 1) setFit(fit + 1);
  });

  return { row, nav, fit };
}

export function Header() {
  const { t } = useTranslation();
  const { pathname } = useRouterLocation();
  const openPalette = useUi((s) => s.openPalette);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const current = activeSection(pathname);
  const ref = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const { row, nav, fit } = useFit();

  // --header-h: sticky toolbars and anchors sit below the header (pinned on every page, the reader included).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    const onScroll = () => setScrolled(scrollY > 4);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header
      ref={ref}
      className={`sticky top-0 z-30 bg-bg transition-colors ${scrolled ? "border-b border-rule" : "border-b border-transparent"}`}
    >
      <div ref={row} className="container-page flex h-14 items-center justify-between gap-4">
        <Link to="/" className="font-display text-[28px] font-bold leading-none text-ink">
          {t("site.name")}
        </Link>

        <nav ref={nav} aria-label={t("nav.menu")} className="flex min-w-0 flex-1 items-center gap-0.5 text-[14px] lg:gap-1 lg:text-[15px]">
          {SECTIONS.map((s) => {
            const active = current === s.key;
            return (
              <Link
                key={s.key}
                to={s.to}
                data-section={s.key}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-14 items-center whitespace-nowrap px-1.5 lg:px-2 ${active ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
              >
                {fit === 0 ? t(s.label) : t(s.short)}
                {active && <span className="absolute inset-x-2 bottom-2 h-0.5 rounded-full bg-accent" aria-hidden="true" />}
              </Link>
            );
          })}
          <MoreMenu active={current === null && EXTRAS.some((x) => pathname === x.to.split("?")[0] || pathname.startsWith(`${x.to}/`))} />
        </nav>

        <div className="-me-2 flex items-center gap-1">
          {fit < 2 ? (
            <SearchPill />
          ) : (
            <IconButton label={t("nav.search")} onClick={() => openPalette()}>
              <Search {...ICON} />
            </IconButton>
          )}
          <ThemeToggle />
          <IconButton label={t("nav.settings")} onClick={() => setSettingsOpen(true)}>
            <Settings {...ICON} />
          </IconButton>
        </div>
      </div>

      {settingsOpen && (
        <Suspense fallback={null}>
          <QuickSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
        </Suspense>
      )}
    </header>
  );
}
