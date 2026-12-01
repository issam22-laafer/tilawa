import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Dialog from "@radix-ui/react-dialog";
import { Info, Languages, Moon, MoreHorizontal, Search, Settings, Smartphone, Sun, X } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { SegmentedControl } from "@/components/ui/Controls";
import { useUi } from "@/components/ui/uiStore";
import { isDarkTheme, useSettings, type Lang } from "@/features/settings/store";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { activeSection, isReaderPath, SECTIONS } from "./nav";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

/** Kept for other modules that list the sections. */
export const NAV = SECTIONS.map((s) => ({ to: s.to, key: s.label }));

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

/** "المزيد" (mobile): settings, theme, language, install, about. */
function MoreMenu({ open, onOpenChange, onSettings }: { open: boolean; onOpenChange: (o: boolean) => void; onSettings: () => void }) {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const installed = usePwa((s) => s.installed);
  const row = "flex min-h-14 w-full items-center gap-4 border-b border-rule text-start text-[17px]";
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Content
          className="fixed inset-0 z-50 overflow-y-auto bg-bg outline-none"
          aria-describedby={undefined}
          // Focus the panel itself: no button tooltip pops open on arrival.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          tabIndex={-1}
        >
          <div className="container-page flex h-14 items-center justify-between">
            <Dialog.Title className="font-display text-[24px] font-bold">{t("nav.more")}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label={t("nav.close")} className="-me-2">
                <X {...ICON} />
              </IconButton>
            </Dialog.Close>
          </div>
          <div className="container-page mt-2 pb-[calc(2rem+env(safe-area-inset-bottom))]">
            <Link to="/" onClick={() => onOpenChange(false)} className={row}>
              <span className="font-display text-[19px] font-bold">{t("site.name")}</span>
              <span className="text-[14px] text-muted">{t("nav.home")}</span>
            </Link>
            {SECTIONS.filter((x) => !x.tab).map((x) => (
              <Link key={x.key} to={x.to} onClick={() => onOpenChange(false)} className={row}>
                <x.icon {...ICON} className="text-muted" aria-hidden="true" />
                {t(x.label)}
              </Link>
            ))}
            <button
              type="button"
              className={row}
              onClick={() => {
                onOpenChange(false);
                onSettings();
              }}
            >
              <Settings {...ICON} className="text-muted" aria-hidden="true" />
              {t("nav.settings")}
            </button>
            <div className={`${row} flex-wrap justify-between gap-y-2 py-2`}>
              <span className="flex items-center gap-4">
                <Moon {...ICON} className="text-muted" aria-hidden="true" />
                {t("settings.theme")}
              </span>
              <SegmentedControl
                size="sm"
                label={t("settings.theme")}
                value={theme}
                onChange={setTheme}
                options={[
                  { value: "light", label: t("settings.light") },
                  { value: "dark", label: t("settings.dark") },
                  { value: "system", label: t("settings.system") },
                ]}
              />
            </div>
            <div className={`${row} flex-wrap justify-between gap-y-2 py-2`}>
              <span className="flex items-center gap-4">
                <Languages {...ICON} className="text-muted" aria-hidden="true" />
                {t("footer.language")}
              </span>
              <SegmentedControl size="sm" label={t("footer.language")} value={lang} onChange={setLang} options={LANGS.map((l) => ({ value: l.code, label: l.label }))} />
            </div>
            {!installed && (
              <button
                type="button"
                className={row}
                onClick={() => {
                  onOpenChange(false);
                  startInstall();
                }}
              >
                <Smartphone {...ICON} className="text-muted" aria-hidden="true" />
                {t("pwa.install")}
              </button>
            )}
            <Link to="/about" onClick={() => onOpenChange(false)} className={row}>
              <Info {...ICON} className="text-muted" aria-hidden="true" />
              {t("footer.about")}
            </Link>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Header() {
  const { t } = useTranslation();
  const { pathname } = useRouterLocation();
  const openPalette = useUi((s) => s.openPalette);
  const [moreOpen, setMoreOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const current = activeSection(pathname);
  const reader = isReaderPath(pathname);
  const ref = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);

  // --header-h feeds scroll-margin for anchors; 0 in the reader, where the header scrolls away.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => document.documentElement.style.setProperty("--header-h", reader ? "0px" : `${el.offsetHeight}px`);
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
  }, [reader]);

  return (
    <header
      ref={ref}
      className={`z-30 bg-bg transition-colors ${reader ? "relative" : "sticky top-0"} ${scrolled && !reader ? "border-b border-rule" : "border-b border-transparent"}`}
    >
      <div className="container-page flex h-14 items-center justify-between gap-4">
        <Link to="/" className="font-display text-[28px] font-bold leading-none text-ink">
          {t("site.name")}
        </Link>

        <nav aria-label={t("nav.menu")} className="hidden min-w-0 flex-1 items-center gap-0.5 text-[14px] md:flex lg:gap-1 lg:text-[15px] xl:gap-3">
          {SECTIONS.map((s) => {
            const active = current === s.key;
            return (
              <NavLink
                key={s.key}
                to={s.to}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-14 items-center whitespace-nowrap px-1.5 lg:px-2 ${active ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
              >
                {/* Short labels until there's room for the full ones. */}
                <span className="xl:hidden [.tafsir-split_&]:inline">{t(s.short)}</span>
                <span className="hidden xl:inline [.tafsir-split_&]:hidden">{t(s.label)}</span>
                {active && <span className="absolute inset-x-2 bottom-2 h-0.5 rounded-full bg-accent" aria-hidden="true" />}
              </NavLink>
            );
          })}
        </nav>

        <div className="-me-2 flex items-center gap-1">
          <span className="hidden lg:block [.tafsir-split_&]:hidden">
            <SearchPill />
          </span>
          <IconButton label={t("nav.search")} onClick={() => openPalette()} className="lg:hidden [.tafsir-split_&]:inline-flex">
            <Search {...ICON} />
          </IconButton>
          <span className="hidden md:inline-flex">
            <ThemeToggle />
          </span>
          <span className="hidden md:inline-flex">
            <IconButton label={t("nav.settings")} onClick={() => setSettingsOpen(true)}>
              <Settings {...ICON} />
            </IconButton>
          </span>
          <IconButton label={t("nav.more")} onClick={() => setMoreOpen(true)} className="md:hidden">
            <MoreHorizontal {...ICON} />
          </IconButton>
        </div>
      </div>

      <MoreMenu open={moreOpen} onOpenChange={setMoreOpen} onSettings={() => setSettingsOpen(true)} />
      {settingsOpen && (
        <Suspense fallback={null}>
          <QuickSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
        </Suspense>
      )}
    </header>
  );
}

/** Mobile bottom tab bar (inside the BottomDock). */
export function TabBar() {
  const { t } = useTranslation();
  const { pathname } = useRouterLocation();
  const current = activeSection(pathname);
  return (
    <nav aria-label={t("nav.sections")} className="border-t border-rule bg-surface md:hidden">
      <ul className="grid h-14 grid-cols-6">
        {SECTIONS.filter((s) => s.tab).map((s) => {
          const active = current === s.key;
          return (
            <li key={s.key}>
              <Link
                to={s.to}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-full min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] ${active ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
              >
                {/* Current section: a 24×3 accent bar above the icon, the icon in accent, the label in ink. */}
                {active && <span className="absolute top-0 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-b-full bg-accent" aria-hidden="true" />}
                <s.icon size={21} strokeWidth={active ? 2 : 1.6} className={active ? "text-accent" : ""} aria-hidden="true" />
                <span className="max-w-full truncate px-0.5">{t(s.short)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
