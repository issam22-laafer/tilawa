import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toMinutes } from "@/lib/api/prayer";
import { usePrayerDay } from "./usePrayerDay";
import { FIVE, usePrayerSettings } from "./prayerStore";

let adhanAudio: HTMLAudioElement | null = null;

export function playAdhan(sound: "adhan-1" | "adhan-2" | "none", onEnd?: () => void) {
  if (sound === "none") return;
  stopAdhan();
  adhanAudio = new Audio(`/audio/${sound}.mp3`);
  adhanAudio.addEventListener("ended", () => onEnd?.());
  void adhanAudio.play().catch(() => onEnd?.());
}

export function stopAdhan() {
  adhanAudio?.pause();
  adhanAudio = null;
}

function notify(title: string, body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body, icon: "/icons/icon-192.png", tag: title });
  } catch {
    /* some mobile browsers only allow notifications from a service worker */
    void navigator.serviceWorker?.ready.then((r) => r.showNotification(title, { body, icon: "/icons/icon-192.png", tag: title }));
  }
}

/**
 * No backend: while the site is open, check every 20s whether a prayer time (or the reminder
 * before it) has just been reached. Fired keys are persisted so a reload doesn't repeat them.
 */
export function AdhanScheduler() {
  const { t } = useTranslation();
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
          playAdhan(adhan.sound);
          notify(t("adhan.timeFor", { name }), place.name);
        });
      const r = adhan.remindBefore;
      if (r > 0 && nowMin >= at - r && nowMin < at - r + 2)
        fire(`${date}|${k}|remind`, () => notify(t("adhan.reminder", { name, n: r }), place.name));
    }
  }, [q.data, nowMin, date, place, adhan, t]);

  return null;
}
