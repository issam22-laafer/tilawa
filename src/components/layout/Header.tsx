import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Home, Search, Settings, type LucideIcon } from "lucide-react";
import { useUi } from "@/components/ui/uiStore";
import type { Lang } from "@/features/settings/store";
import { activeSection, EXTRAS, SECTIONS } from "./nav";
import { QuickSettings } from "./QuickSettings";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

/** The app mark: the first letter of the site name (from src/config via i18n) on the brand green. */
export function LogoMark({ size = 40 }: { size?: number }) {
  const { t } = useTranslation();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[var(--r-md)] bg-[var(--green)] pb-[0.12em] font-semibold leading-none text-on-accent"
      style={{ width: size, height: size, fontSize: size * 0.5 }}
      aria-hidden="true"
    >
      {t("site.name").trim()[0]}
    </span>
  );
}

/*
 * Compact rail (768–1279px, 88px): 64px items, a 24px icon over a 12px label, a 56×32 tint pill behind the
 * active icon. Expanded (≥1280px, 256px): 44px rows, icon then label, the active row on the tint.
 */
const ITEM =
  "press group flex w-full flex-col items-center justify-center gap-1 rounded-[var(--r-md)] py-1.5 text-center text-[12px] leading-tight xl:h-11 xl:flex-row xl:justify-start xl:gap-3 xl:px-3 xl:py-0 xl:text-start xl:text-[15px]";
const PILL = "inline-flex h-8 w-14 shrink-0 items-center justify-center rounded-full transition-colors xl:h-auto xl:w-auto";

function RailLink({ to, label, short, icon: Icon, section, active }: { to: string; label: string; short: string; icon: LucideIcon; section?: string; active: boolean }) {
  return (
    <li data-section={section}>
      <Link
        to={to}
        aria-current={active ? "page" : undefined}
        title={label !== short ? label : undefined}
        className={`${ITEM} min-h-16 xl:min-h-0 ${active ? "font-semibold text-text xl:bg-accent-tint xl:text-accent" : "text-text-2 hover:text-text xl:hover:bg-surface-2"}`}
      >
        <span className={`${PILL} ${active ? "bg-accent-tint text-accent xl:bg-transparent" : "group-hover:bg-surface-2 xl:group-hover:bg-transparent"}`}>
          <Icon size={24} strokeWidth={1.5} aria-hidden="true" />
        </span>
        <span className="w-full truncate px-1 xl:hidden">{short}</span>
        <span className="hidden min-w-0 flex-1 truncate xl:block">{label}</span>
      </Link>
    </li>
  );
}

/**
 * Desktop and tablet navigation: a fixed side rail on the start edge, the same on every page. Logo, a search
 * button (a field when expanded), the main destinations, the tools (wide screens), and the gear at the bottom.
 * Each destination takes its own section accent when active. Its width goes to --rail-w.
 */
export function Header() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const openPalette = useUi((s) => s.openPalette);
  const current = activeSection(pathname);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  const kbd = mac ? "⌘K" : "Ctrl K";

  useEffect(() => {
    document.documentElement.style.setProperty("--header-h", "0px");
  }, []);

  const tools = EXTRAS.filter((x) => x.group === "worship");
  const extraActive = (to: string) => {
    const [path, query] = to.split("?");
    return pathname === path && (!query || search.includes(query));
  };

  return (
    <aside className="chrome fixed inset-y-0 start-0 z-20 flex w-[var(--rail-w)] flex-col border-e border-border bg-surface print:hidden" aria-label={t("nav.menu")}>
      <Link to="/" className="press mx-auto mt-4 flex items-center gap-3 rounded-[var(--r-md)] p-1 xl:mx-4">
        <LogoMark />
        <span className="hidden text-[20px] font-semibold leading-none text-text xl:block">{t("site.name")}</span>
        <span className="sr-only xl:hidden">{t("site.name")}</span>
      </Link>

      {/* Search: an icon in the compact rail, a field-like button when expanded. */}
      <div className="mt-4 px-3 xl:px-4">
        <button
          type="button"
          onClick={() => openPalette()}
          aria-label={`${t("nav.search")} (${kbd})`}
          className={`${ITEM} min-h-16 text-text-2 hover:text-text xl:min-h-0 xl:border xl:border-border-input xl:bg-surface xl:hover:bg-surface-2`}
        >
          <span className={`${PILL} xl:w-auto`}>
            <Search size={24} strokeWidth={1.5} className="xl:h-5 xl:w-5" aria-hidden="true" />
          </span>
          <span className="w-full truncate xl:hidden">{t("nav.search")}</span>
          <span className="hidden min-w-0 flex-1 truncate text-text-3 xl:block">{t("nav.searchDots")}</span>
          <kbd className="hidden rounded-[6px] border border-border px-1.5 font-ui text-[12px] text-text-3 xl:inline" dir="ltr">
            {kbd}
          </kbd>
        </button>
      </div>

      <nav aria-label={t("nav.sections")} className="mt-2 flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-2 [scrollbar-width:none] xl:px-4">
        <ul className="space-y-1 xl:space-y-0.5">
          <RailLink to="/" label={t("nav.home")} short={t("nav.home")} icon={Home} active={pathname === "/"} />
          {SECTIONS.map((s) => (
            <RailLink key={s.key} to={s.to} label={t(s.label)} short={t(s.short)} icon={s.icon} section={s.key} active={current === s.key} />
          ))}
        </ul>
        {/* Tools: wide screens only; narrower screens reach them from Home's quick tiles. */}
        <div className="mx-3 my-3 hidden h-px bg-border xl:block" />
        <ul className="hidden space-y-0.5 xl:block">
          {tools.map((x) => (
            <RailLink key={x.key} to={x.to} label={t(x.label)} short={t(x.label)} icon={x.icon} section={x.section} active={current === null && extraActive(x.to)} />
          ))}
        </ul>
      </nav>

      <div className="border-t border-border px-3 py-3 xl:px-4">
        <QuickSettings>
          <button type="button" aria-label={t("nav.settings")} className={`${ITEM} min-h-16 text-text-2 hover:text-text xl:min-h-0 xl:hover:bg-surface-2`}>
            <span className={PILL}>
              <Settings size={24} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="w-full truncate xl:hidden">{t("nav.settings")}</span>
            <span className="hidden min-w-0 flex-1 truncate xl:block">{t("nav.settings")}</span>
          </button>
        </QuickSettings>
      </div>
    </aside>
  );
}
