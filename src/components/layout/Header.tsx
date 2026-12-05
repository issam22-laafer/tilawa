import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { ChevronDown, Moon, Search, Settings, Smartphone, Sun } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useUi } from "@/components/ui/uiStore";
import { isDarkTheme, useSettings, type Lang } from "@/features/settings/store";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { activeSection, EXTRAS, isReaderPath, SECTIONS } from "./nav";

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
  const item = "flex min-h-10 cursor-pointer items-center gap-3 rounded-[6px] px-3 text-[14px] text-ink outline-none data-[highlighted]:bg-ink/[.06]";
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
        <Dropdown.Content align="start" sideOffset={4} collisionPadding={12} className="surface z-50 min-w-52 rounded-[8px] p-1">
          {EXTRAS.map((x, i) => (
            <div key={x.key}>
              {i > 0 && EXTRAS[i - 1].group !== x.group && <Dropdown.Separator className="my-1 h-px bg-rule" />}
              <Dropdown.Item asChild className={item}>
                <Link to={x.to}>
                  <x.icon size={18} strokeWidth={1.6} className="text-muted" aria-hidden="true" />
                  {t(x.label)}
                </Link>
              </Dropdown.Item>
            </div>
          ))}
          {!installed && (
            <Dropdown.Item className={item} onSelect={startInstall}>
              <Smartphone size={18} strokeWidth={1.6} className="text-muted" aria-hidden="true" />
              {t("pwa.install")}
            </Dropdown.Item>
          )}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

export function Header() {
  const { t } = useTranslation();
  const { pathname } = useRouterLocation();
  const openPalette = useUi((s) => s.openPalette);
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

        <nav aria-label={t("nav.menu")} className="flex min-w-0 flex-1 items-center gap-0.5 text-[14px] lg:gap-1 lg:text-[15px] xl:gap-3">
          {SECTIONS.map((s) => {
            const active = current === s.key;
            return (
              <Link
                key={s.key}
                to={s.to}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-14 items-center whitespace-nowrap px-1.5 lg:px-2 ${active ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
              >
                {/* Short labels until there's room for the full ones. */}
                <span className="xl:hidden [.tafsir-split_&]:inline">{t(s.short)}</span>
                <span className="hidden xl:inline [.tafsir-split_&]:hidden">{t(s.label)}</span>
                {active && <span className="absolute inset-x-2 bottom-2 h-0.5 rounded-full bg-accent" aria-hidden="true" />}
              </Link>
            );
          })}
          <MoreMenu active={current === null && EXTRAS.some((x) => pathname === x.to.split("?")[0] || pathname.startsWith(`${x.to}/`))} />
        </nav>

        <div className="-me-2 flex items-center gap-1">
          <span className="hidden lg:block [.tafsir-split_&]:hidden">
            <SearchPill />
          </span>
          <IconButton label={t("nav.search")} onClick={() => openPalette()} className="lg:hidden [.tafsir-split_&]:inline-flex">
            <Search {...ICON} />
          </IconButton>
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
