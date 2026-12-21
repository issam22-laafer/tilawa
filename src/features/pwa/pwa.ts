import { create } from "zustand";
import { persist } from "zustand/middleware";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaState {
  installEvent: BeforeInstallPromptEvent | null;
  installed: boolean;
  /** Installed from this browser at some point: a normal tab can't see the installed app, so it is remembered. */
  installedHere: boolean;
  /** The install popup is hidden until this time ("Not now"). */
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
    (set) => ({ installEvent: null, installed: standalone(), installedHere: false, installPromptUntil: 0, updateReady: false, applyUpdate: null, set: (p) => set(p) }),
    {
      name: "rahiquna-pwa",
      version: 2,
      partialize: (s) => ({ installedHere: s.installedHere, installPromptUntil: s.installPromptUntil }),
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
  if (standalone()) usePwa.getState().set({ installedHere: true });
  // index.html captures the event before any module loads (it can fire very early on repeat visits).
  const w = window as Window & { __installEvent?: BeforeInstallPromptEvent };
  // The browser only offers what isn't installed: an offer also means the app was removed since.
  const offer = (installEvent: BeforeInstallPromptEvent) => usePwa.getState().set({ installEvent, installedHere: false });
  const take = () => w.__installEvent && offer(w.__installEvent);
  take();
  window.addEventListener("installprompt-ready", take);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer(e as BeforeInstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => usePwa.getState().set({ installed: true, installedHere: true, installEvent: null }));
  matchMedia("(display-mode: standalone)").addEventListener("change", (e) => usePwa.getState().set({ installed: e.matches }));
}

export async function promptInstall() {
  const ev = usePwa.getState().installEvent;
  if (!ev) return;
  await ev.prompt(); // Chrome's own "Install app?" confirmation
  const { outcome } = await ev.userChoice;
  // An offer can be used once; Chrome sends a fresh one later if the user declined.
  (window as Window & { __installEvent?: unknown }).__installEvent = undefined;
  usePwa.getState().set({ installEvent: null, ...(outcome === "accepted" && { installed: true, installedHere: true }) });
  if (outcome === "accepted") void navigator.storage?.persist?.();
}
