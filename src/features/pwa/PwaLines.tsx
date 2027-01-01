import { useLocation } from "react-router-dom";
import { isBookPath } from "@/components/layout/nav";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast, useToast } from "@/components/ui/Toast";
import { useRegisterSW } from "virtual:pwa-register/react";
import { buttonClass } from "@/components/ui/Button";
import { usePlayer } from "@/features/player/store";
import { promptInstall, usePwa } from "./pwa";
import { canInstallHere, startInstall } from "./InstallDialog";
import { isCrawler, whenUsed } from "@/lib/visitor";

/**
 * New version waiting → a toast that stays until the user answers (it used to vanish after 8 s and not come
 * back that session, easy to miss), never while audio plays or a sheet is open. "Not now" hides it for 24 h. The update stays
 * reachable in Settings ("Update available"). Nothing reloads unless the user asks.
 */
const LATER_KEY = "rahiquna-update-later-until";
let updateTimer: ReturnType<typeof setInterval> | undefined;
/** The offline copy is for those who use the site: at once where it is already kept or the app is installed, else at the first touch. */
export function UpdatePrompt() {
  const [wanted, setWanted] = useState(() => !isCrawler && (!!navigator.serviceWorker?.controller || usePwa.getState().installed));
  useEffect(() => (wanted || isCrawler ? undefined : whenUsed(() => setWanted(true))), [wanted]);
  return wanted ? <Updates /> : null;
}

function Updates() {
  const { t } = useTranslation();
  const playing = usePlayer((s) => s.status === "playing");
  const setPwa = usePwa((s) => s.set);
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Look for a new deploy every hour while the app stays open (one timer, even when the layout remounts).
      if (reg && !updateTimer) updateTimer = setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });
  useEffect(() => {
    setPwa({ updateReady: needRefresh, applyUpdate: needRefresh ? () => void updateServiceWorker(true) : null });
  }, [needRefresh, updateServiceWorker, setPwa]);
  useEffect(() => {
    // No once-per-session flag: until the user answers, the toast comes back after audio stops or on the next load.
    if (!needRefresh || playing) return;
    if (Number(localStorage.getItem(LATER_KEY) || 0) > Date.now()) return;
    let id = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      // Wait while a sheet or dialog is open, so the toast never sits on top of it.
      if (document.querySelector('[role="dialog"]')) {
        retry = setTimeout(show, 4000);
        return;
      }
      id = toast(t("pwa.updateReady"), {
        sticky: true,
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

/** Time to see the page before the offer, and for Chrome's one-tap install event to arrive. */
const INSTALL_DELAY = 5000;
const DAY = 86_400_000;

/**
 * The install offer, from the first visit, on any page, until the app is installed. A small card above the dock, not a dialog:
 * it never blocks the page, and Google ranks mobile pages lower when a popup covers what the visitor came for.
 * "Not now" hides it for a week.
 */
export function InstallPopup() {
  const { t } = useTranslation();
  const hidden = usePwa((s) => s.installed || s.installedHere || s.installPromptUntil > Date.now());
  const oneTap = usePwa((s) => !!s.installEvent);
  const playing = usePlayer((s) => s.status === "playing");
  const { pathname } = useLocation();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (hidden || ready || !canInstallHere()) return;
    let timer: ReturnType<typeof setTimeout>;
    const show = () => {
      // Never over an open sheet or dialog: try again once it may have closed.
      if (document.querySelector('[role="dialog"]')) timer = setTimeout(show, 4000);
      else setReady(true);
    };
    timer = setTimeout(show, INSTALL_DELAY);
    return () => clearTimeout(timer);
  }, [hidden, ready]);
  // Nor over the mushaf, which has the whole window.
  if (hidden || !ready || playing || isBookPath(pathname)) return null;

  const snooze = (days: number) => usePwa.getState().set({ installPromptUntil: Date.now() + days * DAY });
  const install = async () => {
    if (!oneTap) {
      // The browser has no install button for sites (iPhone, Firefox…): show the steps. Whether they were followed can't be known.
      snooze(30);
      return startInstall();
    }
    await promptInstall();
    if (usePwa.getState().installed) toast(t("install.done"));
    else snooze(7);
  };
  return (
    <aside
      data-install-popup=""
      aria-labelledby="install-popup-h"
      className="toast-in pointer-events-none fixed inset-x-0 z-[35] flex justify-center px-3 md:justify-end md:px-6 print:hidden"
      style={{ bottom: "calc(var(--dock-h, 0px) + 12px)" }}
    >
      <div className="pointer-events-auto w-full max-w-[420px] rounded-[var(--r-lg)] border border-border bg-surface p-4 shadow-2">
        <div className="flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" width={48} height={48} className="size-12 shrink-0 rounded-[12px]" />
          <div className="min-w-0 flex-1">
            <p id="install-popup-h" className="font-semibold text-text">
              {t("pwa.popupTitle")}
            </p>
            <p className="mt-0.5 text-[14px] leading-snug text-text-2">{t("pwa.popupBody")}</p>
          </div>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" className={buttonClass("ghost", "sm")} onClick={() => snooze(7)}>
            {t("install.later")}
          </button>
          <button type="button" className={buttonClass("primary", "sm")} onClick={() => void install()}>
            {t("pwa.installShort")}
          </button>
        </div>
      </div>
    </aside>
  );
}

/** Text-link install action (footer, settings, menu). Shown until the app is installed, in every browser. */
export function InstallLink({ className = buttonClass("secondary", "sm") }: { className?: string }) {
  const { t } = useTranslation();
  const installed = usePwa((s) => s.installed);
  if (installed) return null;
  return (
    <button type="button" className={className} onClick={startInstall}>
      {t("pwa.install")}
    </button>
  );
}
