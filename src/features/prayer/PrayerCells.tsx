import { useTranslation } from "react-i18next";
import { Bell } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import { usePrayerSettings, type Prayer5 } from "./prayerStore";
import { SIX, toMinutes, type NextPrayer, type TimingsMap } from "@/lib/api/prayer";
import { useSettings } from "@/features/settings/store";
import { formatClock, useNumber } from "@/lib/format";
import { useRemaining } from "./usePrayerDay";

/** The six times in ruled cells: past = muted, upcoming = ink, next = accent with a live line. */
export function PrayerCells({
  timings,
  nowMin,
  next,
  large = false,
  bells = false,
}: {
  timings: TimingsMap | undefined;
  nowMin: number;
  next: NextPrayer | null;
  large?: boolean;
  /** Prayer page: a bell per prayer toggles its adhan; the countdown lives above, so cells don't repeat it. */
  bells?: boolean;
}) {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const remaining = useRemaining();
  const adhan = usePrayerSettings((s) => s.adhan);
  const setPrayer = usePrayerSettings((s) => s.set);

  async function toggleBell(k: Prayer5) {
    const on = !adhan.enabled[k];
    setPrayer({ adhan: { ...adhan, enabled: { ...adhan.enabled, [k]: on } } });
    const name = t(`prayer.${k.toLowerCase()}`);
    // Ask for notification permission the first time a bell is turned on.
    if (on && typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission();
    toast(on ? t("adhan.bellOn", { name }) : t("adhan.bellOff", { name }));
  }

  return (
    <ol className="mt-5 grid grid-cols-3 gap-px border-y border-rule bg-rule md:grid-cols-6">
      {SIX.map((k) => {
        const time = timings?.[k];
        const isNext = next?.key === k;
        const past = time ? toMinutes(time) <= nowMin && !isNext : false;
        // Next: tint + 3px accent top bar + accent text. Passed today: faint time. Others: muted name, ink time.
        const nameTone = isNext ? "font-semibold text-accent" : "text-muted";
        const timeTone = isNext ? "text-accent" : past ? "text-faint" : "text-ink";
        const on = k !== "Sunrise" && adhan.enabled[k as Prayer5];
        const blocked = on && typeof Notification !== "undefined" && Notification.permission === "denied";
        return (
          <li
            key={k}
            className={`px-3 sm:px-4 ${large ? "py-7" : "py-5"} ${isNext ? "bg-accent-tint shadow-[inset_0_3px_0_var(--accent)]" : "bg-bg"}`}
            aria-current={isNext ? "time" : undefined}
          >
            <div className={`flex items-center justify-between gap-1 ${nameTone} ${large ? "text-[15px]" : "text-[14px]"}`}>
              {t(`prayer.${k.toLowerCase()}`)}
              {bells && k !== "Sunrise" && (
                <IconButton
                  label={t(adhan.enabled[k as Prayer5] ? "adhan.bellOffLabel" : "adhan.bellOnLabel", { name: t(`prayer.${k.toLowerCase()}`) })}
                  aria-pressed={adhan.enabled[k as Prayer5]}
                  className={`relative -me-2 h-8 w-8 ${blocked ? "!text-warn" : on ? "!text-accent" : "text-muted"}`}
                  title={blocked ? t("adhan.notificationsBlocked") : undefined}
                  onClick={() => void toggleBell(k as Prayer5)}
                >
                  <Bell size={16} strokeWidth={on ? 2 : 1.6} fill={on ? "currentColor" : "none"} aria-hidden="true" />
                  {blocked && <span className="absolute end-0.5 top-0.5 text-[11px] font-bold leading-none" aria-hidden="true">!</span>}
                </IconButton>
              )}
            </div>
            {time ? (
              <div
                className={`mt-1 font-medium leading-tight tabular-nums ${timeTone} ${large ? "text-[28px] sm:text-[34px]" : "text-[24px] sm:text-[28px]"}`}
              >
                {formatClock(time, clock, digits, lang)}
              </div>
            ) : (
              <div className="skeleton mt-2 h-7 w-20" aria-hidden="true" />
            )}
            {!bells && <div className={`mt-1 min-h-[1.4em] text-[13px] ${isNext ? "text-ink" : ""}`}>{isNext && next ? remaining(next.minutesLeft) : null}</div>}
          </li>
        );
      })}
    </ol>
  );
}
