import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SwitchTrack, TextToggle } from "@/components/ui/Controls";
import { useNumber } from "@/lib/format";
import { FIVE, adhanMode, usePrayerSettings } from "./prayerStore";
import { useLocation } from "./locationStore";
import { useCalcParams } from "@/lib/api/prayer";
import { computeDay, dayInZone } from "@/lib/prayer/calc";
import { buildIcs, downloadFile } from "@/lib/prayer/ics";
import { APP_SLUG } from "@/config/app";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { IconBadge } from "@/components/ui/IconBadge";
import { notify, playAdhan } from "./AdhanScheduler";
import { toast } from "@/components/ui/Toast";
import { AdhanPicker, useAdhanLabel } from "./AdhanPicker";
import { AdhanStateButton } from "./PrayerGrid";
import { NO_ADHAN, adhanFrom, getAdhan, isAdhanReady } from "./adhans";
import { useDownloads } from "@/lib/offline";
import { BadgeInfo, BellOff, BellRing, Sparkles, Sunrise, CalendarPlus, ChevronLeft, ChevronRight, Info, Play, Square, Timer, TriangleAlert, Volume2, VolumeX, type LucideIcon } from "lucide-react";

/** Export the next 30 days with alarms: the phone's calendar then reminds even when the app is closed. */
export function useIcsExport() {
  const { t } = useTranslation();
  const place = useLocation((s) => s.current);
  const c = useCalcParams(place);
  if (!place) return null;
  return (before = 0) => {
    const names = Object.fromEntries(FIVE.map((k) => [k, t(`prayer.${k.toLowerCase()}`)]));
    const start = dayInZone(place.timezone);
    const base = Date.UTC(start.y, start.m - 1, start.d);
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(base + i * 86_400_000);
      const date = {
        y: d.getUTCFullYear(),
        m: d.getUTCMonth() + 1,
        d: d.getUTCDate(),
      };
      return {
        date,
        at: computeDay(place.lat, place.lng, place.timezone, date, {
          method: c.method,
          school: c.school,
          latitudeRule: c.latitudeRule,
          tune: c.tuneMap,
        }).at,
      };
    });
    downloadFile(
      `${APP_SLUG}-prayer-times-30d.ics`,
      buildIcs(days, {
        place: place.name,
        names,
        alarmMinutes: before,
        refreshReminder: {
          title: t("adhan.refreshTitle"),
          body: t("adhan.refreshBody"),
        },
      }),
      "text/calendar",
    );
  };
}

/** Notification permission, kept current (the Permissions API reports changes made in the browser's own settings too). */
const permListeners = new Set<() => void>();
let permWatched = false;
function subscribePerm(cb: () => void) {
  permListeners.add(cb);
  if (!permWatched && navigator.permissions?.query) {
    permWatched = true;
    void navigator.permissions
      .query({ name: "notifications" as PermissionName })
      .then((st) => (st.onchange = () => permListeners.forEach((l) => l())))
      .catch(() => {});
  }
  addEventListener("focus", cb);
  return () => {
    permListeners.delete(cb);
    removeEventListener("focus", cb);
  };
}
export function useNotificationPermission(): NotificationPermission | "unsupported" {
  return useSyncExternalStore(subscribePerm, () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission), () => "default");
}
export function requestNotifications() {
  if (typeof Notification === "undefined" || Notification.permission !== "default") return Promise.resolve();
  return Notification.requestPermission().then(() => permListeners.forEach((l) => l()));
}

/** A bare switch for a panel row's end (the row carries the title). */
function SwitchOnly({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="inline-flex h-11 shrink-0 items-center px-1">
      <SwitchTrack checked={checked} />
    </button>
  );
}

/** One row of the panel: icon, title and value on one line, an optional control under them, actions at the end. */
function Row({ icon, title, value, children, end, onClick }: { icon: LucideIcon; title: string; value?: ReactNode; children?: ReactNode; end?: ReactNode; onClick?: () => void }) {
  const Chevron = document.documentElement.dir === "rtl" ? ChevronLeft : ChevronRight;
  const head = (
    <>
      <IconBadge icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text">{title}</span>
        {value && <span className="mt-0.5 block text-[14px] text-text-2">{value}</span>}
      </span>
    </>
  );
  return (
    <div className="border-t border-border px-4 py-4 md:px-5">
      <div className="flex items-center gap-3">
        {onClick ? (
          <button type="button" onClick={onClick} className="flex min-w-0 flex-1 items-center gap-3 text-start">
            {head}
            <Chevron size={18} strokeWidth={1.5} className="shrink-0 text-text-3" aria-hidden="true" />
          </button>
        ) : (
          head
        )}
        {end}
      </div>
      {children && <div className="mt-3 ps-[52px]">{children}</div>}
    </div>
  );
}

/** The adhan voice: what is chosen, a preview, and the picker (tap the row). */
function SoundRow({ target = "main" }: { target?: "main" | "fajr" }) {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const own = usePrayerSettings((s) => (target === "fajr" ? s.adhan.fajrSound : s.adhan.sound));
  const main = usePrayerSettings((s) => s.adhan.sound);
  // Fajr with no voice of its own plays the main one.
  const sound = own ?? main;
  const label = useAdhanLabel(sound);
  const chosen = getAdhan(sound);
  const missing = useDownloads((s) => !!chosen && !isAdhanReady(chosen, s.items));
  const [testing, setTesting] = useState(false);
  const [picker, setPicker] = useState(false);
  const stopTest = useRef<() => void>(() => {});
  useEffect(() => () => stopTest.current(), []);
  const from = chosen && adhanFrom(chosen, lang);

  return (
    <>
      <Row
        icon={target === "fajr" ? Sunrise : Volume2}
        title={target === "fajr" ? t("adhan.fajrSound") : t("adhan.sound")}
        value={
          target === "fajr" && !own ? (
            t("adhan.sameAsOthers")
          ) : (
            <>
              <span className="font-medium text-text">{label}</span>
              {from && <> · {from}</>}
            </>
          )
        }
        onClick={() => {
          stopTest.current();
          setPicker(true);
        }}
        end={
          sound !== NO_ADHAN && (
            <IconButton
              label={testing ? t("adhan.stop") : t("adhan.preview")}
              aria-pressed={testing}
              className={testing ? "bg-accent-tint text-accent" : "text-accent"}
              onClick={() => {
                if (testing) {
                  stopTest.current();
                  setTesting(false);
                } else {
                  setTesting(true);
                  stopTest.current = playAdhan(sound, () => setTesting(false));
                }
              }}
            >
              {testing ? <Square size={16} strokeWidth={1.8} /> : <Play size={18} strokeWidth={1.7} />}
            </IconButton>
          )
        }
      >
        {missing ? <p className="text-[13px] text-warning">{t("adhan.notDownloadedHint")}</p> : null}
      </Row>
      <AdhanPicker open={picker} onOpenChange={setPicker} target={target} />
    </>
  );
}

/** Export 30 days to the phone's calendar: the one reminder that also works with the app closed. */
function CalendarReminders() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const exportIcs = useIcsExport();
  const [before, setBefore] = useState(0);
  if (!exportIcs) return null;
  return (
    <section aria-labelledby="ics-h" className="mt-4 rounded-[var(--r-lg)] border border-border bg-surface p-4 md:p-5">
      <div className="flex items-start gap-3">
        <IconBadge icon={CalendarPlus} />
        <div className="min-w-0 flex-1">
          <h3 id="ics-h" className="font-semibold text-text">
            {t("adhan.calendarTitle")}
          </h3>
          <p className="mt-0.5 text-[14px] leading-[1.6] text-text-2">{t("adhan.calendarHint")}</p>
        </div>
      </div>
      <div className="mt-4 ps-[52px]">
        <TextToggle<number>
          className="text-[14px]"
          label={t("adhan.calendarAlarm")}
          value={before}
          onChange={setBefore}
          options={[0, 5, 10, 15].map((v) => ({ value: v, label: v ? t("adhan.minutesBefore", { n: n(v) }) : t("adhan.atTime") }))}
        />
        {/* Long labels (French) wrap instead of widening the page. */}
        <Button variant="tonal" icon={<CalendarPlus />} className="mt-3 h-auto min-h-10 max-w-full !whitespace-normal py-2 text-start" onClick={() => exportIcs(before)}>
          {t("adhan.calendarExport", { n: n(30) })}
        </Button>
      </div>
    </section>
  );
}

/**
 * The adhan panel of the prayer page: where things stand (how many prayers call, whether notifications can show),
 * the five prayers' states in one row, then the voice and the reminder. Then the limit (a closed app can't call) and the
 * calendar export, which works around it.
 */
export function AdhanSettings() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const adhan = usePrayerSettings((s) => s.adhan);
  const set = usePrayerSettings((s) => s.set);
  const perm = useNotificationPermission();
  const on = FIVE.filter((k) => adhanMode(adhan, k) !== "off").length;
  // One tap does all of it: allowing notifications alone used to leave every prayer off, so nothing ever came.
  const enable = async () => {
    if (!on) set({ adhan: { ...adhan, enabled: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true } } });
    await requestNotifications();
    if (typeof Notification !== "undefined" && Notification.permission === "denied") toast(t("adhan.notificationsBlocked"), { duration: 8000 });
  };

  const status =
    perm === "unsupported"
      ? { tone: "text-text-2", text: t("adhan.noNotifications") }
      : perm === "denied"
        ? { tone: "text-warning", text: t("adhan.notificationsBlocked") }
        : perm === "default"
          ? { tone: "text-text-2", text: t("adhan.permissionCard") }
          : { tone: "text-success", text: t("adhan.notificationsOn") };

  return (
    <div>
      <div className="overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
        {/* Where things stand. */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-4 md:px-5">
          <span className={`grid size-10 shrink-0 place-items-center rounded-full ${on ? "bg-accent text-on-accent" : "bg-surface-2 text-text-2"}`} aria-hidden="true">
            {on ? <BellRing size={20} strokeWidth={1.7} /> : <BellOff size={20} strokeWidth={1.7} />}
          </span>
          <div className="min-w-[12rem] flex-1">
            <p className="font-semibold text-text">{on ? t("adhan.activeFor", { n: n(on), total: n(5) }) : t("adhan.allOff")}</p>
            <p className={`mt-0.5 flex items-center gap-1.5 text-[13px] ${status.tone}`}>
              {perm === "denied" && <TriangleAlert size={14} strokeWidth={1.8} aria-hidden="true" />}
              {status.text}
            </p>
          </div>
          {!on || perm === "default" ? (
            <Button variant="primary" size="sm" icon={<BellRing />} className="max-sm:h-auto max-sm:min-h-11 max-sm:w-full max-sm:whitespace-normal max-sm:py-2" onClick={() => void enable()}>
              {t(on ? "adhan.allow" : "adhan.enableAll")}
            </Button>
          ) : (
            perm === "granted" && (
              <Button
                variant="secondary"
                size="sm"
                className="max-sm:ms-[52px]"
                onClick={() => {
                  notify(t("adhan.testTitle"), t("adhan.testBody"));
                  toast(t("adhan.testSent"), { duration: 8000 });
                }}
              >
                {t("adhan.test")}
              </Button>
            )
          )}
        </div>

        {/* The five prayers: tap one to choose adhan, silent notification or off. */}
        <div role="group" aria-label={t("adhan.perPrayer")} className="@container grid grid-cols-5 border-t border-border">
          {FIVE.map((k) => (
            <div key={k} className="min-w-0 border-s border-border first:border-s-0">
              <AdhanStateButton k={k} variant="cell" />
            </div>
          ))}
        </div>

        <SoundRow />
        <SoundRow target="fajr" />
        <Row icon={VolumeX} title={t("adhan.quick")} value={t("adhan.quickHint")} />

        <Row icon={Timer} title={t("adhan.remind")} value={t("adhan.remindHint")}>
          <TextToggle<number>
            label={t("adhan.remind")}
            value={adhan.remindBefore}
            onChange={(v) => set({ adhan: { ...adhan, remindBefore: v } })}
            options={[0, 5, 10, 15, 30].map((v) => ({ value: v, label: v ? t("player.minutesShort", { n: n(v) }) : t("player.repeatOff") }))}
          />
        </Row>

        <Row icon={Sparkles} title={t("adhan.adhkarReminders")} value={t("adhan.adhkarRemindersHint")} end={<SwitchOnly label={t("adhan.adhkarReminders")} checked={!!adhan.adhkarReminders} onChange={(v) => set({ adhan: { ...adhan, adhkarReminders: v } })} />} />
        {"setAppBadge" in navigator && (
          <Row icon={BadgeInfo} title={t("adhan.badge")} value={t("adhan.badgeHint")} end={<SwitchOnly label={t("adhan.badge")} checked={!!adhan.badge} onChange={(v) => set({ adhan: { ...adhan, badge: v } })} />} />
        )}
      </div>

      {/* Before the calendar card, which is the way around it. */}
      <p className="mt-4 flex gap-2 text-[14px] leading-[1.6] text-text">
        <Info size={18} strokeWidth={1.6} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
        {t("adhan.honestNote")}
      </p>
      <CalendarReminders />
    </div>
  );
}
