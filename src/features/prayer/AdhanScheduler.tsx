import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { BellRing, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "react-i18next";
import { afterClose } from "@/components/ui/Sheet";
import { onDoubleTap } from "@/lib/doubleTap";
import { toMinutes } from "@/lib/api/prayer";
import { usePrayerDay } from "./usePrayerDay";
import { FIVE, usePrayerSettings } from "./prayerStore";
import { appName } from "@/config/app";
import { useSettings } from "@/features/settings/store";
import { formatClock, useNumber } from "@/lib/format";
import { usePlayer } from "@/features/player/store";
import { DEFAULT_ADHAN, NO_ADHAN, getAdhan, resolveAdhanSrc, soundFor, type AdhanId } from "./adhans";
import { toast } from "@/components/ui/Toast";
import { useHabitReminders } from "@/features/habits/useHabitReminders";

/**
 * One audio element for every adhan, reused: browsers (Safari above all) only let a page start sound on its own once
 * that element has played inside a tap. `primeAdhanAudio` does that silently on the first tap of the session, so the
 * adhan can start at prayer time with nobody touching the screen.
 */
let el: HTMLAudioElement | null = null;
let current: object | null = null;
let primed = false;
let revokeSrc: (() => void) | undefined;
let endCb: (() => void) | undefined;
/** 0.05 s of silence. */
const SILENCE = `data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACA${"gICA".repeat(133)}`;

function audioEl() {
  if (!el) {
    el = new Audio();
    el.preload = "auto";
  }
  return el;
}

export function primeAdhanAudio() {
  if (primed || useAdhanNow.getState().name || endCb) return;
  primed = true;
  const a = audioEl();
  a.src = SILENCE;
  a.muted = true;
  void a
    .play()
    .then(() => a.pause())
    .catch(() => (primed = false))
    .finally(() => (a.muted = false));
}

/** The prayer whose adhan is playing right now (drives the banner); `blocked` when the browser refused to start the sound. */
const useAdhanNow = create<{
  name: string | null;
  blocked: boolean;
  retry?: () => void;
}>()(() => ({ name: null, blocked: false }));

/**
 * Play an adhan from adhans.ts; falls back to the bundled one when the chosen recording can't be had (offline, removed).
 * Returns a stop that only stops this playback (a preview's cleanup must not cut a prayer's adhan that took over).
 */
export function playAdhan(sound: AdhanId, onEnd?: () => void, bannerName?: string): () => void {
  if (sound === NO_ADHAN) return () => {};
  stopAdhan();
  const a = audioEl();
  const token = {};
  current = token;
  const end = () => {
    if (current !== token) return;
    current = null;
    useAdhanNow.setState({ name: null, blocked: false, retry: undefined });
    revokeSrc?.();
    revokeSrc = undefined;
    endCb = undefined;
    onEnd?.();
  };
  endCb = end;
  if (bannerName)
    useAdhanNow.setState({
      name: bannerName,
      blocked: false,
      retry: undefined,
    });
  // The recitation would talk over the adhan.
  if (usePlayer.getState().status === "playing") void import("@/features/player/engine").then((m) => m.pause());

  const start = (src: string, isFallback: boolean) => {
    if (current !== token) return;
    a.onended = end;
    // A stream that fails (offline, host down): the bundled adhan rather than silence.
    a.onerror = () => (isFallback ? end() : start(getAdhan(DEFAULT_ADHAN)!.url, true));
    a.src = src;
    a.currentTime = 0;
    a.play().catch((e: unknown) => {
      if (current !== token) return;
      // Autoplay refused (no tap yet this session): keep the banner with a play button instead of failing silently.
      if (bannerName && e instanceof DOMException && e.name === "NotAllowedError")
        useAdhanNow.setState({
          blocked: true,
          retry: () => void a.play().then(() => useAdhanNow.setState({ blocked: false }), end),
        });
      else if (!(e instanceof DOMException && e.name === "AbortError")) end();
    });
  };
  void resolveAdhanSrc(sound).then(({ src, fallback, revoke }) => {
    if (current !== token) return revoke?.();
    revokeSrc = revoke;
    start(src, fallback);
  });
  return () => current === token && stopAdhan();
}

/** Stop whatever adhan plays (its onEnd runs, so a preview button resets too). */
export function stopAdhan() {
  if (el) {
    el.onended = el.onerror = null;
    el.pause();
  }
  if (endCb) endCb();
  else useAdhanNow.setState({ name: null, blocked: false, retry: undefined });
}

/** Non-blocking banner at the top while an adhan plays with the app open: "It's time for Dhuhr" + Stop. */
export function AdhanBanner() {
  const { t } = useTranslation();
  const { name, blocked, retry } = useAdhanNow();
  // Quicker than finding the button: two taps anywhere, or Esc.
  useEffect(() => (name && !blocked ? onDoubleTap(stopAdhan) : undefined), [name, blocked]);
  if (!name) return null;
  return (
    <div className="toast-in fixed inset-x-0 top-[calc(env(safe-area-inset-top)+8px)] z-[60] flex justify-center px-4 md:start-[var(--rail-w)]" data-section="prayer" role="status">
      <div className="flex max-w-[480px] flex-1 items-center gap-3 rounded-[var(--r-md)] border border-border bg-surface py-2 ps-4 pe-2 shadow-2">
        <BellRing size={20} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-text">{t("adhan.timeFor", { name })}</p>
          {!blocked && <p className="text-[13px] leading-[1.5] text-text-2">{t("adhan.quickNow")}</p>}
        </div>
        {blocked && retry && (
          <Button size="sm" icon={<Play />} onClick={retry}>
            {t("adhan.playNow")}
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={stopAdhan}>
          {blocked ? t("common.close") : t("adhan.stop")}
        </Button>
      </div>
    </div>
  );
}

/** The brand's app icon, and the monochrome seal Android shows in the status bar (badge). */
const NOTIFY = { icon: "/icons/icon-192.png", badge: "/icons/badge-96.png" };

/** Open an in-app path from outside React (a notification tap): the router follows popstate. */
function openPath(url: string) {
  if (location.pathname === url) return;
  // A sheet is open: it closes first and takes its own entry with it, or a later Back would do nothing.
  if ((history.state as { sheet?: number } | null)?.sheet != null) {
    afterClose(() => openPath(url));
    return history.back();
  }
  // A key of its own, as the router gives: without one it took the place on the page kept for the last page opened so.
  const at = (history.state as { idx?: number } | null)?.idx ?? 0;
  history.pushState({ usr: null, key: Math.random().toString(36).slice(2, 10), idx: at + 1 }, "", url);
  dispatchEvent(new PopStateEvent("popstate"));
}

export function notify(title: string, body: string, url = "/prayer-times") {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  // "Maghrib · رحيقنا": the site name in the title, since a web notification may show only the browser's name.
  const full = `${title} · ${appName(useSettings.getState().lang)}`;
  try {
    const n = new Notification(full, { body, ...NOTIFY, tag: title });
    n.onclick = () => {
      focus();
      openPath(url);
      n.close();
    };
  } catch {
    /* some mobile browsers only allow notifications from a service worker */
    void navigator.serviceWorker?.ready.then((r) =>
      r.showNotification(full, {
        body,
        ...NOTIFY,
        tag: title,
        data: { url },
      }),
    );
  }
}

/** How long after a missed prayer time it is still worth mentioning. */
const LATE_MINUTES = 30;

/** Re-render on a Web Worker tick and whenever the tab becomes visible again; returns the count of them. */
function useReliableTick() {
  const [tick, setTick] = useState(0);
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
  return tick;
}

/**
 * No backend: while the site is open, check on a worker tick (and when the tab becomes visible) whether a prayer time (or the reminder
 * before it) has just been reached. Fired keys are persisted so a reload doesn't repeat them.
 */
export function AdhanScheduler() {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  /** The minute of the last check ("date" + minutes): tells a prayer slept through from an alert switched on after it. */
  const lastCheck = useRef<{ date: string; min: number } | null>(null);
  useHabitReminders(useReliableTick(), notify, openPath);
  const { place, q, nowMin, date, next } = usePrayerDay(20_000);
  const adhan = usePrayerSettings((s) => s.adhan);
  const wantsSound = FIVE.some((k) => adhan.enabled[k] && !adhan.silent?.[k] && soundFor(adhan, k) !== NO_ADHAN);

  // A notification tapped while the app is open (sw.ts): go to its page.
  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw) return;
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === "OPEN_PATH" && typeof e.data.url === "string" && e.data.url.startsWith("/")) openPath(e.data.url);
    };
    sw.addEventListener("message", onMsg);
    return () => sw.removeEventListener("message", onMsg);
  }, []);

  // Unlock sound on the first tap of the session, so the adhan can start later without one.
  useEffect(() => {
    if (!wantsSound) return;
    const opts = { capture: true, passive: true } as const;
    const off = () => {
      removeEventListener("pointerdown", once, opts);
      removeEventListener("keydown", once, opts);
    };
    const once = () => {
      primeAdhanAudio();
      off();
    };
    addEventListener("pointerdown", once, opts);
    addEventListener("keydown", once, opts);
    return off;
  }, [wantsSound]);

  useEffect(() => {
    const timings = q.data?.timings;
    if (!place || !timings || !date) return;
    const { fired, set } = usePrayerSettings.getState();
    // Another open tab (or the installed app beside a browser tab) may have fired it already: read what it saved,
    // so the adhan doesn't play twice.
    let saved: string[] = [];
    try {
      saved = JSON.parse(localStorage.getItem(usePrayerSettings.persist.getOptions().name!) ?? "null")?.state?.fired ?? [];
    } catch {
      /* unreadable storage: this tab's own list still prevents repeats here */
    }
    const today = [...new Set([...fired, ...saved])].filter((k) => k.startsWith(date));
    const fire = (key: string, fn: () => void) => {
      if (today.includes(key)) return;
      fn();
      set({ fired: [...today, key] });
      today.push(key);
    };
    const since = lastCheck.current?.date === date ? lastCheck.current.min : -1;
    lastCheck.current = { date, min: nowMin };
    for (const k of FIVE) {
      if (!adhan.enabled[k]) continue;
      const at = toMinutes(timings[k]);
      const name = t(`prayer.${k.toLowerCase()}`);
      // The adhan itself only within the 2 minutes after the time, never late after the tab wakes up.
      if (nowMin >= at && nowMin < at + 2)
        fire(`${date}|${k}|adhan`, () => {
          if (!adhan.silent?.[k]) playAdhan(soundFor(adhan, k), undefined, name);
          notify(t("adhan.timeFor", { name }), place.name);
        });
      // The phone froze or closed the app over the prayer time: say so on waking (no adhan, it would be late), not nothing.
      else if (nowMin >= at + 2 && nowMin < at + LATE_MINUTES && since < at)
        fire(`${date}|${k}|adhan`, () => {
          const late = t("adhan.late", { name, time: formatClock(timings[k], clock, digits, lang) });
          if (document.visibilityState === "visible") toast(late, { duration: 8000 });
          else notify(late, place.name);
        });
      const r = adhan.remindBefore;
      if (r > 0 && nowMin >= at - r && nowMin < at - r + 2)
        fire(`${date}|${k}|remind`, () => notify(t("adhan.reminder", { name, n: r }), place.name));
    }

    // Morning adhkar 15 minutes after Fajr, evening adhkar 15 minutes after Asr (their customary times).
    if (adhan.adhkarReminders)
      for (const [k, slug] of [
        ["Fajr", "morning"],
        ["Asr", "evening"],
      ] as const) {
        const at = toMinutes(timings[k]) + 15;
        if (nowMin >= at && nowMin < at + 2)
          fire(`${date}|${k}|adhkar`, () => {
            const title = t(`adhan.adhkarTime_${slug}`);
            const url = `/adhkar/${slug}`;
            if (document.visibilityState === "visible") toast(title, { action: { label: t("adhan.openAdhkar"), run: () => openPath(url) } });
            else notify(title, t(`adhkar.${slug}`), url);
          });
      }
  }, [q.data, nowMin, date, place, adhan, t, clock, digits, lang]);

  // The app icon counts down the last hour before the next prayer (installed app; Chromium and Safari).
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    if (!nav.setAppBadge) return;
    if (adhan.badge && next && next.minutesLeft <= 60) void nav.setAppBadge(Math.max(1, Math.ceil(next.minutesLeft))).catch(() => {});
    else void nav.clearAppBadge?.().catch(() => {});
  }, [adhan.badge, next?.minutesLeft, next]);

  return <AdhanBanner />;
}
