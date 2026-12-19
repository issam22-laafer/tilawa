import { create } from "zustand";
import { persist } from "zustand/middleware";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaState {
  installEvent: BeforeInstallPromptEvent | null;
  installed: boolean;
  iosHintDismissed: boolean;
  visits: number;
  /** The Home install card is hidden until this time ("Not now" snoozes it for 30 days). */
  installPromptUntil: number;
  /** A new version is waiting; applyUpdate activates it and reloads (session only). */
  updateReady: boolean;
  applyUpdate: (() => void) | null;
  set: (p: Partial<Omit<PwaState, "set">>) => void;
}

const standalone = () =>
  typeof window !== "undefined" &&
  (matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

export const usePwa = create<PwaState>()(
  persist(
    (set) => ({ installEvent: null, installed: standalone(), iosHintDismissed: false, visits: 0, installPromptUntil: 0, updateReady: false, applyUpdate: null, set: (p) => set(p) }),
    {
      name: "rahiquna-pwa",
      version: 2,
      partialize: (s) => ({ iosHintDismissed: s.iosHintDismissed, visits: s.visits, installPromptUntil: s.installPromptUntil }),
      // v1 hid the card for good on "Not now"; those users get it back after the 30-day snooze from now.
      migrate: (state, version) => {
        const s = state as { installPromptDismissed?: boolean; installPromptUntil?: number };
        if (version < 2) return { ...s, installPromptUntil: s.installPromptDismissed ? Date.now() + 30 * 86_400_000 : 0 } as PwaState;
        return state as PwaState;
      },
    },
  ),
);

/** Called once from main.tsx, before React, so the early beforeinstallprompt event is never missed. */
export function listenForInstall() {
  // Count app starts (once per browser session) for the smart install prompt.
  if (!sessionStorage.getItem("visit-counted")) {
    sessionStorage.setItem("visit-counted", "1");
    queueMicrotask(() => usePwa.getState().set({ visits: usePwa.getState().visits + 1 }));
  }
  // index.html captures the event before any module loads (it can fire very early on repeat visits).
  const w = window as Window & { __installEvent?: BeforeInstallPromptEvent };
  const take = () => w.__installEvent && usePwa.getState().set({ installEvent: w.__installEvent });
  take();
  window.addEventListener("installprompt-ready", take);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    usePwa.getState().set({ installEvent: e as BeforeInstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => usePwa.getState().set({ installed: true, installEvent: null }));
  matchMedia("(display-mode: standalone)").addEventListener("change", (e) => usePwa.getState().set({ installed: e.matches }));
}

export async function promptInstall() {
  const ev = usePwa.getState().installEvent;
  if (!ev) return;
  await ev.prompt(); // Chrome's own "Install app?" confirmation
  const { outcome } = await ev.userChoice;
  // An offer can be used once; Chrome sends a fresh one later if the user declined.
  (window as Window & { __installEvent?: unknown }).__installEvent = undefined;
  usePwa.getState().set({ installEvent: null, installed: outcome === "accepted" });
  if (outcome === "accepted") void navigator.storage?.persist?.();
}

/** iPhone/iPad Safari (no beforeinstallprompt; install is manual via the Share sheet). */
export const isIosSafari = () => {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
};
