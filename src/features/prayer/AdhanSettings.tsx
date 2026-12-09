import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Switch, TextToggle } from "@/components/ui/Controls";
import { useNumber } from "@/lib/format";
import { FIVE, usePrayerSettings } from "./prayerStore";
import { useLocation } from "./locationStore";
import { useCalcParams } from "@/lib/api/prayer";
import { computeTimings, dayInZone } from "@/lib/prayer/calc";
import { buildIcs, downloadFile } from "@/lib/prayer/ics";
import { APP_SLUG } from "@/config/app";
import { Button } from "@/components/ui/Button";
import { playAdhan, stopAdhan } from "./AdhanScheduler";
import { buttonClass } from "@/components/ui/Button";
import { Bell, CalendarPlus, CircleCheck, Play, Square, Timer, Volume2, type LucideIcon } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { Note } from "@/components/ui/Display";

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
      const date = { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
      return { date, timings: computeTimings(place.lat, place.lng, place.timezone, date, { method: c.method, school: c.school, latitudeRule: c.latitudeRule, tune: c.tuneMap }) };
    });
    downloadFile(
      `${APP_SLUG}-prayer-times-30d.ics`,
      buildIcs(days, { tz: place.timezone, place: place.name, names, alarmMinutes: before, refreshReminder: { title: t("adhan.refreshTitle"), body: t("adhan.refreshBody") } }),
      "text/calendar",
    );
  };
}

/** One setting of the adhan section: its icon on the section tint, a title, then the control. */
function Block({ icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <section className="flex gap-3 border-b border-border py-5 last:border-b-0">
      <IconBadge icon={icon} />
      <div className="min-w-0 flex-1">
        <h3 className="pt-2 text-[16px] font-semibold leading-snug text-text">{title}</h3>
        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}

function CalendarReminders() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const exportIcs = useIcsExport();
  const [before, setBefore] = useState(0);
  if (!exportIcs) return null;
  return (
    <Block icon={CalendarPlus} title={t("adhan.calendarTitle")}>
      <Note>{t("adhan.calendarHint")}</Note>
      <TextToggle<number>
        className="mt-3 text-[14px]"
        label={t("adhan.calendarAlarm")}
        value={before}
        onChange={setBefore}
        options={[0, 5, 10, 15].map((v) => ({ value: v, label: v ? t("adhan.minutesBefore", { n: n(v) }) : t("adhan.atTime") }))}
      />
      {/* Long labels (French) wrap instead of widening the page. */}
      <Button variant="tonal" icon={<CalendarPlus />} className="mt-3 h-auto min-h-10 max-w-full !whitespace-normal py-2 text-start" onClick={() => exportIcs(before)}>
        {t("adhan.calendarExport", { n: n(30) })}
      </Button>
    </Block>
  );
}

/** `perPrayer` false on the prayer page, where each prayer row has its own bell. */
export function AdhanSettings({ perPrayer = true }: { perPrayer?: boolean }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const p = usePrayerSettings();
  const perm = typeof Notification !== "undefined" ? Notification.permission : "denied";
  const [testing, setTesting] = useState(false);
  const supported = typeof Notification !== "undefined";

  return (
    <div>
      {/* Status first: notifications on (the prayer page's card above asks for them when they are not). */}
      {supported && perm === "granted" && (
        <p className="flex items-center gap-2 border-b border-border py-4 text-[14px] font-medium text-success">
          <CircleCheck size={18} strokeWidth={1.75} aria-hidden="true" />
          {t("adhan.notificationsOn")}
        </p>
      )}
      {!supported && <Note tone="warning" className="my-4">{t("adhan.noNotifications")}</Note>}
      {/* Where the per-prayer switches are: the bell in each prayer cell above, said once, clearly. */}
      {!perPrayer && (
        <Note tone="tip" icon={Bell} className="mt-4">
          {t("adhan.bellHint")}
        </Note>
      )}
      {perPrayer &&
        FIVE.map((k) => (
          <div key={k} className="border-b border-border">
            <Switch checked={p.adhan.enabled[k]} onChange={(v) => p.set({ adhan: { ...p.adhan, enabled: { ...p.adhan.enabled, [k]: v } } })} label={t(`prayer.${k.toLowerCase()}`)} />
          </div>
        ))}
      <Block icon={Volume2} title={t("adhan.sound")}>
        <TextToggle
          label={t("adhan.sound")}
          value={p.adhan.sound}
          onChange={(v) => p.set({ adhan: { ...p.adhan, sound: v } })}
          options={[
            { value: "adhan-1", label: t("adhan.sound1") },
            { value: "adhan-2", label: t("adhan.sound2") },
            { value: "none", label: t("adhan.silent") },
          ]}
        />
        {p.adhan.sound !== "none" && (
          <button
            type="button"
            aria-pressed={testing}
            className={buttonClass("tonal", "sm", "mt-3")}
            onClick={() => {
              if (testing) {
                stopAdhan();
                setTesting(false);
              } else {
                playAdhan(p.adhan.sound, () => setTesting(false));
                setTesting(true);
              }
            }}
          >
            {testing ? <Square size={16} strokeWidth={1.75} aria-hidden="true" /> : <Play size={16} strokeWidth={1.75} aria-hidden="true" />}
            {testing ? t("adhan.stop") : t("adhan.preview")}
          </button>
        )}
      </Block>
      <Block icon={Timer} title={t("adhan.remind")}>
        <TextToggle<number>
          label={t("adhan.remind")}
          value={p.adhan.remindBefore}
          onChange={(v) => p.set({ adhan: { ...p.adhan, remindBefore: v } })}
          options={[0, 5, 10, 15, 30].map((v) => ({ value: v, label: v ? t("player.minutesShort", { n: n(v) }) : t("player.repeatOff") }))}
        />
      </Block>
      <CalendarReminders />
    </div>
  );
}
