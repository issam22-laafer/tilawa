import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { Sheet } from "@/components/ui/Sheet";
import { promptInstall, usePwa } from "./pwa";
import { useNumber } from "@/lib/format";

type Platform = "ios" | "ios-other" | "android-firefox" | "android-samsung" | "android" | "mac-safari" | "desktop-firefox" | "desktop";

/** Where the browser keeps its own "install" command, when it gives websites no prompt. */
function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS/.test(ua) ? "ios-other" : "ios";
  if (/Android/.test(ua)) {
    if (/Firefox/.test(ua)) return "android-firefox";
    if (/SamsungBrowser/.test(ua)) return "android-samsung";
    return "android";
  }
  if (/Firefox/.test(ua)) return "desktop-firefox";
  if (/Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return "mac-safari";
  return "desktop";
}

const useInstallDialog = create<{ open: boolean; set: (o: boolean) => void }>()((set) => ({ open: false, set: (open) => set({ open }) }));

/** One action everywhere: the native prompt when the browser offers it, otherwise clear steps. */
export function startInstall() {
  if (usePwa.getState().installEvent) void promptInstall();
  else useInstallDialog.getState().set(true);
}

export function useCanShowInstall() {
  return usePwa((s) => !s.installed);
}

export function InstallDialog() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const open = useInstallDialog((s) => s.open);
  const set = useInstallDialog((s) => s.set);
  const canPrompt = usePwa((s) => !!s.installEvent);
  if (!open) return null;
  const platform = detectPlatform();
  const steps = (t(`install.${platform}`, { returnObjects: true }) as string[]) ?? [];

  return (
    <Sheet open={open} onOpenChange={set} variant="center" title={t("pwa.install")}>
      <p className="leading-[1.8] text-muted">{t("install.why")}</p>
      <ol className="mt-5 space-y-3">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 leading-[1.8]">
            <span className="w-5 shrink-0 text-accent tabular-nums">{n(i + 1)}.</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      {canPrompt && (
        <button type="button" className="mt-6 rounded-[4px] bg-ink px-5 py-2 text-bg" onClick={() => void promptInstall().then(() => set(false))}>
          {t("pwa.install")}
        </button>
      )}
    </Sheet>
  );
}
