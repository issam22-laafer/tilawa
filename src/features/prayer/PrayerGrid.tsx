import { useTranslation } from "react-i18next";
import * as Menu from "@/components/ui/dropdown";
import { Bell, BellOff, Volume2 } from "lucide-react";
import { MENU, MENU_ITEM } from "@/components/ui/menuStyle";
import { toast } from "@/components/ui/Toast";
import { useSettings } from "@/features/settings/store";
import { SIX, dayMinutes, type NextPrayer, type TimingsMap } from "@/lib/api/prayer";
import { formatClock, useNumber } from "@/lib/format";
import { adhanMode, usePrayerSettings, type AdhanMode, type Prayer5 } from "./prayerStore";
import { useRemaining } from "./usePrayerDay";

const MODE_ICON: Record<AdhanMode, typeof Bell> = { sound: Volume2, silent: Bell, off: BellOff };

/**
 * Adhan state for one prayer: sound, silent notification or off, as a small menu on an icon button
 * ("cell": a tile with the prayer's name and the state, for the adhan panel's row of five).
 */
export function AdhanStateButton({ k, variant = "icon" }: { k: Prayer5; variant?: "icon" | "cell" }) {
  const { t } = useTranslation();
  const adhan = usePrayerSettings((s) => s.adhan);
  const setPrayer = usePrayerSettings((s) => s.set);
  const mode = adhanMode(adhan, k);
  const Icon = MODE_ICON[mode];
  const name = t(`prayer.${k.toLowerCase()}`);
  const label = `${t("adhan.stateFor", { name })}: ${t(`adhan.mode_${mode}`)}`;
  const choose = async (m: AdhanMode) => {
    setPrayer({ adhan: { ...adhan, enabled: { ...adhan.enabled, [k]: m !== "off" }, silent: { ...adhan.silent, [k]: m === "silent" } } });
    if (m !== "off" && typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission();
    // "On" would be a lie while the browser blocks notifications.
    const blocked = m !== "off" && typeof Notification !== "undefined" && Notification.permission === "denied";
    toast(blocked ? t("adhan.notificationsBlocked") : t(`adhan.mode_${m}_toast`, { name }), blocked ? { duration: 8000 } : undefined);
  };
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        {variant === "cell" ? (
          <button
            type="button"
            aria-label={label}
            className={`flex min-h-[84px] w-full min-w-0 flex-col items-center justify-center gap-1 px-0.5 py-3 transition-colors hover:bg-[color-mix(in_oklab,var(--text)_5%,transparent)] ${mode === "off" ? "" : "bg-accent-tint"}`}
          >
            <Icon size={20} strokeWidth={1.6} className={mode === "off" ? "text-text-3" : "text-accent"} aria-hidden="true" />
            <span className={`max-w-full truncate text-[14px] @max-[300px]:text-[12px] @max-[260px]:text-[10.5px] ${mode === "off" ? "text-text-2" : "font-semibold text-text"}`}>{name}</span>
            <span className={`max-w-full truncate text-[11px] @max-[260px]:text-[9.5px] ${mode === "off" ? "text-text-3" : "text-accent"}`}>{t(`adhan.mode_${mode}`)}</span>
          </button>
        ) : (
          <button
            type="button"
            aria-label={label}
            title={label}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-[color-mix(in_oklab,var(--text)_6%,transparent)] ${mode === "off" ? "text-text-2" : "text-accent"}`}
          >
            <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align={variant === "cell" ? "center" : "end"} sideOffset={4} className={MENU}>
          <Menu.RadioGroup value={mode} onValueChange={(v) => void choose(v as AdhanMode)}>
            {(["sound", "silent", "off"] as const).map((m) => {
              const I = MODE_ICON[m];
              return (
                <Menu.RadioItem key={m} value={m} className={MENU_ITEM}>
                  <I size={20} strokeWidth={1.5} aria-hidden="true" />
                  <span className="flex-1">{t(`adhan.mode_${m}`)}</span>
                  <Menu.ItemIndicator className="h-2 w-2 rounded-full bg-accent" />
                </Menu.RadioItem>
              );
            })}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

/**
 * Home's six times as soft chips with small corners, like the site's action buttons (3×2 on phones, one row from 768px).
 * Past: muted. Next: accent text on the accent tint, with the time remaining. Upcoming: ink.
 */
export function PrayerGrid({
  timings,
  nowMin,
  next,
  live = true,
  large = false,
  bells = false,
  friday = false,
}: {
  timings: TimingsMap | undefined;
  nowMin: number;
  next: NextPrayer | null;
  /** The grid shows today (past / next states apply). */
  live?: boolean;
  large?: boolean;
  bells?: boolean;
  friday?: boolean;
}) {
  const { t } = useTranslation();
  const { digits, lang } = useNumber();
  const clock = useSettings((s) => s.clock);
  const remaining = useRemaining();
  return (
    <ol className="grid grid-cols-3 gap-2 md:grid-cols-6">
      {SIX.map((k) => {
        const isNext = live && next?.key === k;
        // After Isha the next one is tomorrow's Fajr, at its own time.
        const time = isNext ? next?.time : timings?.[k];
        const past = live && !!time && !isNext && (!!next?.tomorrow || dayMinutes(timings!, k) <= nowMin);
        const tone = isNext ? "text-accent" : past ? "text-text-2" : "text-text";
        return (
          <li
            key={k}
            aria-current={isNext ? "time" : undefined}
            className={`relative flex flex-col rounded-[10px] px-3 sm:px-4 ${large ? "min-h-36 py-5" : "min-h-28 py-4"} ${isNext ? "bg-accent-tint" : "bg-surface-2"}`}
          >
            <span className={`flex items-center justify-between gap-1 text-[15px] ${isNext ? "font-semibold" : ""} ${tone}`}>
              {k === "Dhuhr" && friday ? t("prayer.jumuah") : t(`prayer.${k.toLowerCase()}`)}
              {bells && k !== "Sunrise" && (
                <span className="-me-3 -my-2">
                  <AdhanStateButton k={k as Prayer5} />
                </span>
              )}
            </span>
            {time ? (
              <bdi className={`mt-1 font-display font-bold leading-tight tabular-nums ${large ? "text-[40px]" : "text-[30px]"} ${tone}`}>{formatClock(time, clock, digits, lang)}</bdi>
            ) : (
              <span className="skeleton mt-2 block h-8 w-20" aria-hidden="true" />
            )}
            {isNext && next && <span className="mt-auto pt-1 text-[13px] text-accent">{remaining(next.minutesLeft)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
