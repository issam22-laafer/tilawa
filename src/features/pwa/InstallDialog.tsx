import { useState } from "react";
import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { Check } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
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

/** Not in Firefox on a computer, nor inside another app's browser (Facebook, Instagram…): neither can install a site. */
export const canInstallHere = () => detectPlatform() !== "desktop-firefox" && !/FBAN|FBAV|Instagram|; wv\)/.test(navigator.userAgent);

const useInstallDialog = create<{ open: boolean; set: (o: boolean) => void }>()((set) => ({ open: false, set: (open) => set({ open }) }));

/** Every install button opens the site's own dialog first; the browser's confirmation comes after "Install". */
export function startInstall() {
  useInstallDialog.getState().set(true);
}

export function InstallDialog() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const open = useInstallDialog((s) => s.open);
  const set = useInstallDialog((s) => s.set);
  const canPrompt = usePwa((s) => !!s.installEvent);
  const [busy, setBusy] = useState(false);
  if (!open) return null;
  const steps = canPrompt ? [] : ((t(`install.${detectPlatform()}`, { returnObjects: true }) as string[]) ?? []);
  const benefits = t("install.benefits", { returnObjects: true, n: n(5) }) as string[];

  async function install() {
    setBusy(true);
    await promptInstall();
    setBusy(false);
    set(false);
    if (usePwa.getState().installed) toast(t("install.done"));
  }

  return (
    <Sheet open={open} onOpenChange={set} variant="center" title={t("pwa.install")}>
      <div className="flex items-center gap-4">
        <img src="/icons/icon-192.png" alt="" width={56} height={56} className="h-14 w-14 rounded-[12px] border border-rule" />
        <div>
          <p className="font-display text-[24px] font-bold leading-tight">{t("site.name")}</p>
          <p className="text-[13px] text-muted" dir="ltr">
            {location.host}
          </p>
        </div>
      </div>

      <ul className="mt-6 space-y-2.5">
        {benefits.map((b) => (
          <li key={b} className="flex gap-3 leading-[1.7]">
            <Check size={18} strokeWidth={1.6} className="mt-1 shrink-0 text-accent" aria-hidden="true" />
            <span>{b}</span>
          </li>
        ))}
      </ul>

      {canPrompt ? (
        <>
          {/* Dialog actions: secondary first, the primary action last, on the end side (as in ConfirmSheet). */}
          <div className="mt-8 flex flex-wrap justify-end gap-3">
            <Button variant="ghost" onClick={() => set(false)}>
              {t("install.later")}
            </Button>
            <Button variant="primary" loading={busy} onClick={() => void install()}>
              {t("install.confirm")}
            </Button>
          </div>
          <p className="mt-3 text-[13px] text-muted">{t("install.browserConfirms")}</p>
        </>
      ) : (
        <>
          <p className="mt-6 border-t border-rule pt-5 text-[14px] text-muted">{t("install.howTo")}</p>
          <ol className="mt-3 space-y-3">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 leading-[1.8]">
                <span className="w-5 shrink-0 text-accent tabular-nums">{n(i + 1)}.</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex justify-end">
            <Button variant="primary" onClick={() => set(false)}>
              {t("install.ok")}
            </Button>
          </div>
        </>
      )}
    </Sheet>
  );
}
