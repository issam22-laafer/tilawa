import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast, useToast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";
import { useRegisterSW } from "virtual:pwa-register/react";
import { Smartphone, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { usePlayer } from "@/features/player/store";
import { isIosSafari, usePwa } from "./pwa";
import { startInstall } from "./InstallDialog";

/**
 * New version waiting → one toast per session (10 s), never while audio plays or a sheet is open.
 * "Not now" hides it for 24 h. The update stays reachable in Settings ("Update available").
 * Nothing reloads unless the user asks.
 */
const LATER_KEY = "update-later-until";
export function UpdatePrompt() {
  const { t } = useTranslation();
  const playing = usePlayer((s) => s.status === "playing");
  const setPwa = usePwa((s) => s.set);
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Look for a new deploy every hour while the app stays open.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });
  useEffect(() => {
    setPwa({ updateReady: needRefresh, applyUpdate: needRefresh ? () => void updateServiceWorker(true) : null });
  }, [needRefresh, updateServiceWorker, setPwa]);
  useEffect(() => {
    if (!needRefresh || playing || sessionStorage.getItem("update-shown")) return;
    if (Number(localStorage.getItem(LATER_KEY) || 0) > Date.now()) return;
    let id = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      // Wait while a sheet or dialog is open, so the toast never sits on top of it.
      if (document.querySelector('[role="dialog"]')) {
        retry = setTimeout(show, 4000);
        return;
      }
      sessionStorage.setItem("update-shown", "1");
      id = toast(t("pwa.updateReady"), {
        duration: 10_000,
        action: { label: t("pwa.update"), run: () => void updateServiceWorker(true) },
        secondary: { label: t("install.later"), run: () => localStorage.setItem(LATER_KEY, String(Date.now() + 24 * 3600 * 1000)) },
      });
    };
    show();
    return () => {
      clearTimeout(retry);
      if (id) useToast.getState().dismiss(id);
    };
  }, [needRefresh, playing, t, updateServiceWorker]);
  return null;
}

/**
 * Inline install offer (Home), after real engagement: the 2nd visit or the first bookmark. Never in the
 * installed app, never floating over content; "×" dismisses it for good (persisted).
 */
export function InstallCard() {
  const { t } = useTranslation();
  const engaged = usePwa((s) => s.visits >= 2);
  const bookmarked = useLibrary((s) => s.bookmarks.length > 0);
  const dismissed = usePwa((s) => s.installPromptDismissed || s.installed);
  if (dismissed || !(engaged || bookmarked)) return null;
  const dismiss = () => usePwa.getState().set({ installPromptDismissed: true });
  return (
    <aside className="mt-12 flex items-center gap-3 rounded-[12px] border border-rule bg-surface py-3 ps-4 pe-2">
      <Smartphone size={20} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-[14px] leading-snug">{t("pwa.smartPrompt")}</p>
      <button type="button" className={buttonClass("primary", "sm", "shrink-0")} onClick={startInstall}>
        {t("pwa.installShort")}
      </button>
      <IconButton label={t("install.later")} onClick={dismiss} className="shrink-0">
        <X size={18} strokeWidth={1.6} aria-hidden="true" />
      </IconButton>
    </aside>
  );
}

/** Text-link install action (footer, settings, menu). Shown until the app is installed, in every browser. */
export function InstallLink({ className = "link" }: { className?: string }) {
  const { t } = useTranslation();
  const installed = usePwa((s) => s.installed);
  if (installed) return null;
  return (
    <button type="button" className={className} onClick={startInstall}>
      {t("pwa.install")}
    </button>
  );
}

/** One-time, dismissible hint for iOS Safari, where installing is manual. */
export function IosInstallHint() {
  const { t } = useTranslation();
  const installed = usePwa((s) => s.installed);
  const dismissed = usePwa((s) => s.iosHintDismissed);
  const set = usePwa((s) => s.set);
  if (installed || dismissed || !isIosSafari()) return null;
  return (
    <p className="container-page flex items-center justify-center gap-2 border-b border-rule py-1 text-[13px] text-muted">
      {t("pwa.iosHint")}
      <button type="button" aria-label={t("nav.close")} className="inline-flex h-9 w-9 items-center justify-center" onClick={() => set({ iosHintDismissed: true })}>
        <X size={16} strokeWidth={1.6} />
      </button>
    </p>
  );
}
