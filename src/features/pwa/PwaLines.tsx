import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast, useToast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";
import { useRegisterSW } from "virtual:pwa-register/react";
import { X } from "lucide-react";
import { usePlayer } from "@/features/player/store";
import { isIosSafari, usePwa } from "./pwa";
import { startInstall } from "./InstallDialog";

/**
 * New version waiting → a toast with "تحديث" / "لاحقاً". Never while audio plays; "later" holds it
 * until the next app start. Nothing reloads unless the user taps update.
 */
export function UpdatePrompt() {
  const { t } = useTranslation();
  const playing = usePlayer((s) => s.status === "playing");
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
    if (!needRefresh || playing || sessionStorage.getItem("update-later")) return;
    const id = toast(t("pwa.updateReady"), {
      sticky: true,
      action: { label: t("pwa.update"), run: () => void updateServiceWorker(true) },
      secondary: { label: t("install.later"), run: () => sessionStorage.setItem("update-later", "1") },
    });
    return () => useToast.getState().dismiss(id);
  }, [needRefresh, playing, t, updateServiceWorker]);
  return null;
}

/** Smart install prompt: once, after the 2nd visit or the first bookmark; "لاحقاً" dismisses it for good. */
export function SmartInstallPrompt() {
  const { t } = useTranslation();
  const ready = usePwa((s) => s.visits >= 2);
  const bookmarked = useLibrary((s) => s.bookmarks.length > 0);
  const dismissed = usePwa((s) => s.installPromptDismissed || s.installed);
  const show = !dismissed && (ready || bookmarked);
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => {
      if (useToast.getState().current) return; // never on top of another message
      toast(t("pwa.smartPrompt"), {
        sticky: true,
        action: { label: t("pwa.installShort"), run: () => { usePwa.getState().set({ installPromptDismissed: true }); startInstall(); } },
        secondary: { label: t("install.later"), run: () => usePwa.getState().set({ installPromptDismissed: true }) },
      });
    }, 4000);
    return () => clearTimeout(timer);
  }, [show, t]);
  return null;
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
