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
  set: (p: Partial<Omit<PwaState, "set">>) => void;
}

const standalone = () =>
  typeof window !== "undefined" &&
  (matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

export const usePwa = create<PwaState>()(
  persist(
    (set) => ({ installEvent: null, installed: standalone(), iosHintDismissed: false, set: (p) => set(p) }),
    { name: "tilawa-pwa", version: 1, partialize: (s) => ({ iosHintDismissed: s.iosHintDismissed }) },
  ),
);

/** Called once from main.tsx, before React, so the early beforeinstallprompt event is never missed. */
export function listenForInstall() {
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
  await ev.prompt();
  const { outcome } = await ev.userChoice;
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
