import { useEffect, useState } from "react";
import { create } from "zustand";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "react-i18next";
import { toMinutes } from "@/lib/api/prayer";
import { usePrayerDay } from "./usePrayerDay";
import { FIVE, usePrayerSettings } from "./prayerStore";
import { appName } from "@/config/app";
import { useSettings } from "@/features/settings/store";

let adhanAudio: HTMLAudioElement | null = null;

/** The prayer whose adhan is playing right now (drives the banner). */
const useAdhanNow = create<{ name: string | null }>()(() => ({ name: null }));

export function playAdhan(sound: "adhan-1" | "adhan-2" | "none", onEnd?: () => void, bannerName?: string) {
  if (sound === "none") return;
  stopAdhan();
  adhanAudio = new Audio(`/audio/${sound}.mp3`);
  const end = () => {
    useAdhanNow.setState({ name: null });
    onEnd?.();
  };
  adhanAudio.addEventListener("ended", end);
  if (bannerName) useAdhanNow.setState({ name: bannerName });
  void adhanAudio.play().catch(end);
}

export function stopAdhan() {
  adhanAudio?.pause();
  adhanAudio = null;
  useAdhanNow.setState({ name: null });
}

/** Non-blocking banner at the top while an adhan plays with the app open: "It's time for Dhuhr" + Stop. */
export function AdhanBanner() {
  const { t } = useTranslation();
  const name = useAdhanNow((s) => s.name);
  if (!name) return null;
  return (
    <div className="toast-in fixed inset-x-0 top-[calc(env(safe-area-inset-top)+8px)] z-[60] flex justify-center px-4 md:start-[var(--rail-w)]" data-section="prayer" role="status">
      <div className="flex max-w-[480px] flex-1 items-center gap-3 rounded-[var(--r-md)] border border-border bg-surface py-2 ps-4 pe-2 shadow-2">
        <BellRing size={20} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
        <p className="min-w-0 flex-1 font-medium text-text">{t("adhan.timeFor", { name })}</p>
        <Button size="sm" variant="secondary" onClick={stopAdhan}>
          {t("adhan.stop")}
        </Button>
      </div>
    </div>
  );
}

/** The brand's app icon, and the monochrome seal Android shows in the status bar (badge). */
const NOTIFY = { icon: "/icons/icon-192.png", badge: "/icons/badge-96.png" };

function notify(title: string, body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  // "Maghrib · رحيقنا": the site name in the title, since a web notification may show only the browser's name.
  const full = `${title} · ${appName(useSettings.getState().lang)}`;
  try {
    new Notification(full, { body, ...NOTIFY, tag: title });
  } catch {
    /* some mobile browsers only allow notifications from a service worker */
    void navigator.serviceWorker?.ready.then((r) => r.showNotification(full, { body, ...NOTIFY, tag: title }));
  }
}

/** Re-render on a Web Worker tick and whenever the tab becomes visible again. */
function useReliableTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL("../../workers/clock.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = bump;
    } catch {
      /* page timers in usePrayerDay remain as fallback */
    }
    const onVis = () => document.visibilityState === "visible" && bump();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", bump);
    return () => {
      worker?.terminate();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", bump);
    };
  }, []);
}

/**
 * No backend: while the site is open, check on a worker tick (and when the tab becomes visible) whether a prayer time (or the reminder
 * before it) has just been reached. Fired keys are persisted so a reload doesn't repeat them.
 */
export function AdhanScheduler() {
  const { t } = useTranslation();
  useReliableTick();
  const { place, q, nowMin, date } = usePrayerDay(20_000);
  const adhan = usePrayerSettings((s) => s.adhan);

  useEffect(() => {
    const timings = q.data?.timings;
    if (!place || !timings || !date) return;
    const { fired, set } = usePrayerSettings.getState();
    const today = fired.filter((k) => k.startsWith(date));
    const fire = (key: string, fn: () => void) => {
      if (today.includes(key)) return;
      fn();
      set({ fired: [...today, key] });
      today.push(key);
    };
    for (const k of FIVE) {
      if (!adhan.enabled[k]) continue;
      const at = toMinutes(timings[k]);
      const name = t(`prayer.${k.toLowerCase()}`);
      // Within the 2 minutes after the time — never fire hours late after the tab wakes up.
      if (nowMin >= at && nowMin < at + 2)
        fire(`${date}|${k}|adhan`, () => {
          if (!adhan.silent?.[k]) playAdhan(adhan.sound, undefined, name);
          notify(t("adhan.timeFor", { name }), place.name);
        });
      const r = adhan.remindBefore;
      if (r > 0 && nowMin >= at - r && nowMin < at - r + 2)
        fire(`${date}|${k}|remind`, () => notify(t("adhan.reminder", { name, n: r }), place.name));
    }
  }, [q.data, nowMin, date, place, adhan, t]);

  return <AdhanBanner />;
}
