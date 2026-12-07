import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Home, Moon, Search, Settings, Smartphone, Sun, type LucideIcon } from "lucide-react";
import { useUi } from "@/components/ui/uiStore";
import { isDarkTheme, useSettings, type Lang } from "@/features/settings/store";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { activeSection, EXTRAS, SECTIONS } from "./nav";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

const QuickSettings = lazy(() => import("./QuickSettings").then((m) => ({ default: m.QuickSettings })));

// Rail (tablets, small laptops): icon over a short label. Wide screens (xl): icon beside the full label.
const ITEM =
  "press group flex w-full flex-col items-center gap-0.5 rounded-[14px] px-1 py-1 text-center text-[11px] leading-tight xl:flex-row xl:gap-3 xl:px-2 xl:py-1 xl:text-start xl:text-[15px]";
const ICON_BOX = "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] transition-colors";

function SideLink({ to, label, short, icon: Icon, section, active }: { to: string; label: string; short: string; icon: LucideIcon; section?: string; active: boolean }) {
  return (
    <li data-section={section}>
      <Link
        to={to}
        aria-current={active ? "page" : undefined}
        className={`${ITEM} ${active ? "bg-accent-tint font-semibold text-on-tint" : "text-muted hover:bg-ink/[.05] hover:text-ink"}`}
      >
        <span className={`${ICON_BOX} ${active ? "bg-accent text-bg" : "bg-accent-tint text-accent"}`}>
          <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="w-full truncate xl:hidden">{short}</span>
        <span className="hidden min-w-0 flex-1 truncate xl:block">{label}</span>
      </Link>
    </li>
  );
}

function SideButton({ label, icon: Icon, onClick, kbd }: { label: string; icon: LucideIcon; onClick: () => void; kbd?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`${ITEM} text-muted hover:bg-ink/[.05] hover:text-ink`}>
      <span className={`${ICON_BOX} bg-ink/[.05]`}>
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="w-full truncate xl:hidden">{label}</span>
      <span className="hidden min-w-0 flex-1 truncate xl:block">{label}</span>
      {kbd && (
        <kbd className="hidden rounded-[6px] border border-rule px-1.5 font-ui text-[11px] text-muted xl:inline" dir="ltr">
          {kbd}
        </kbd>
      )}
    </button>
  );
}

/**
 * Desktop and tablet navigation: a fixed side rail on the start edge, the same on every page. Each section
 * shows its own colour; the current one fills. Search, theme, settings and install sit at the bottom.
 * Its width goes to --rail-w (content, mini player and toasts sit beside it); --header-h is 0.
 */
export function Header() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const openPalette = useUi((s) => s.openPalette);
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const installed = usePwa((s) => s.installed);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const current = activeSection(pathname);
  const dark = isDarkTheme(theme);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  useEffect(() => {
    document.documentElement.style.setProperty("--header-h", "0px");
  }, []);

  const worship = EXTRAS.filter((x) => x.group === "worship");
  const extraActive = (to: string) => {
    const [path, query] = to.split("?");
    return pathname === path && (!query || search.includes(query));
  };

  return (
    <aside className="fixed inset-y-0 start-0 z-30 flex w-[var(--rail-w)] flex-col border-e border-rule bg-surface print:hidden" aria-label={t("nav.menu")}>
      <Link to="/" className="press mx-auto mt-4 flex items-center gap-3 rounded-[16px] p-1 xl:mx-4 xl:mt-5">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-[13px] bg-primary pb-1 font-display text-[22px] font-bold leading-none text-on-primary" aria-hidden="true">
          {t("site.name").trim()[0]}
        </span>
        <span className="hidden font-display text-[28px] font-bold leading-none text-ink xl:block">{t("site.name")}</span>
        <span className="sr-only xl:hidden">{t("site.name")}</span>
      </Link>

      <nav aria-label={t("nav.sections")} className="mt-3 flex min-h-0 flex-1 flex-col overflow-y-auto px-2 pb-2 [scrollbar-width:none] xl:px-3">
        <ul className="space-y-0.5">
          <SideLink to="/" label={t("nav.home")} short={t("nav.home")} icon={Home} section="neutral" active={pathname === "/"} />
          {SECTIONS.map((s) => (
            <SideLink key={s.key} to={s.to} label={t(s.label)} short={t(s.short)} icon={s.icon} section={s.key} active={current === s.key} />
          ))}
        </ul>
        {/* The rail has room for the sections only; these live on Home's quick tiles there. */}
        <div className="mx-3 my-2 hidden h-px bg-rule xl:block" />
        <ul className="hidden space-y-0.5 xl:block">
          {worship.map((x) => (
            <SideLink key={x.key} to={x.to} label={t(x.label)} short={t(x.label)} icon={x.icon} section={x.section} active={current === null && extraActive(x.to)} />
          ))}
        </ul>
      </nav>

      <div className="space-y-0.5 border-t border-rule px-2 py-2 xl:px-3">
        <SideButton label={t("nav.search")} icon={Search} onClick={() => openPalette()} kbd={mac ? "⌘K" : "Ctrl K"} />
        {!installed && (
          <div className="hidden xl:block">
            <SideButton label={t("pwa.install")} icon={Smartphone} onClick={startInstall} />
          </div>
        )}
        <SideButton label={dark ? t("nav.toLight") : t("nav.toDark")} icon={dark ? Sun : Moon} onClick={() => setTheme(dark ? "light" : "dark")} />
        <SideButton label={t("nav.settings")} icon={Settings} onClick={() => setSettingsOpen(true)} />
      </div>

      {settingsOpen && (
        <Suspense fallback={null}>
          <QuickSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
        </Suspense>
      )}
    </aside>
  );
}
