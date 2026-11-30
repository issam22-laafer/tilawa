import { useTranslation } from "react-i18next";
import { useRegisterSW } from "virtual:pwa-register/react";
import { X } from "lucide-react";
import { usePlayer } from "@/features/player/store";
import { isIosSafari, usePwa } from "./pwa";
import { startInstall } from "./InstallDialog";

/** Quiet bottom line when a new version is waiting. Nothing reloads until the user taps it. */
export function UpdateLine() {
  const { t } = useTranslation();
  const playerOn = usePlayer((s) => s.status !== "idle");
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Look for a new deploy every hour while the app stays open.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });
  if (!needRefresh) return null;
  return (
    <div
      role="status"
      className={`pb-safe fixed inset-x-0 z-40 border-t border-rule bg-bg ${playerOn ? "bottom-[calc(4rem+1px+env(safe-area-inset-bottom))]" : "bottom-0"}`}
    >
      <p className="container-page flex h-11 items-center justify-center gap-2 text-[14px] text-muted">
        {t("pwa.updateReady")}
        <span aria-hidden="true">·</span>
        <button type="button" className="link text-ink" onClick={() => void updateServiceWorker(true)}>
          {t("pwa.update")}
        </button>
      </p>
    </div>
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
