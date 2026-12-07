import { useEffect, useState } from "react";
import { useLocation as useRouterLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Bell, BellOff, Clock, BellRing, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Compass, Haze, LocateFixed, MapPin, Moon, MoonStar, Sun, SunDim, Sunrise, Sunset, Volume2 } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { TILE_GRID, TileCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, CardLabel } from "@/components/ui/Display";
import { MENU, MENU_ITEM } from "@/components/ui/menuStyle";
import { PageHeader, SectionHeader } from "@/components/ui/Page";
import { toast } from "@/components/ui/Toast";
import { useUi } from "@/components/ui/uiStore";
import { useSettings } from "@/features/settings/store";
import { usePrayerDay } from "@/features/prayer/usePrayerDay";
import { useRemaining } from "@/features/prayer/usePrayerDay";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { CalcSettings } from "@/features/prayer/CalcSettings";
import { AdhanSettings } from "@/features/prayer/AdhanSettings";
import { Countdown } from "@/features/prayer/Countdown";
import { adhanMode, usePrayerSettings, type AdhanMode, type Prayer5 } from "@/features/prayer/prayerStore";
import { DayLine, isRamadan } from "@/features/home/Today";
import { dateInZone, hijriDate, SIX, toMinutes, useCalcParams, useTimings, type PrayerKey } from "@/lib/api/prayer";
import { methodName } from "@/lib/prayer/methods";
import { formatClock, useNumber } from "@/lib/format";

const ICONS: Record<PrayerKey, typeof Sun> = { Fajr: Haze, Sunrise, Dhuhr: Sun, Asr: SunDim, Maghrib: Sunset, Isha: Moon };
/** Arabic names shown beside the English and French ones (only the current language's strings are loaded). */
const AR_NAMES: Record<PrayerKey, string> = { Fajr: "الفجر", Sunrise: "الشروق", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };
const MODE_ICON: Record<AdhanMode, typeof Bell> = { sound: Volume2, silent: Bell, off: BellOff };

/** No saved place: the only thing to do is set one. */
function EmptyLocation() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  return (
    <div className="card mt-6 max-w-[560px] p-4 md:p-5">
      <IconBadge icon={MapPin} size="lg" />
      <p className="mt-4 text-[18px] font-semibold">{t("home.setCityPrompt")}</p>
      <p className="mt-1 text-[14px] text-text-3">{t("prayer.locationWhy")}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="primary" icon={<LocateFixed size={18} strokeWidth={1.5} />} loading={geo.status === "locating"} onClick={geo.locate}>
          {t("prayer.useMyLocation")}
        </Button>
        <Button variant="ghost" onClick={() => setCityOpen(true)}>
          {t("prayer.searchCity")}
        </Button>
      </div>
      {geo.status === "denied" && <p className="mt-3 text-[14px] text-text-2">{t("prayer.geoBlocked")}</p>}
    </div>
  );
}

/** Adhan state for one prayer: sound, silent notification or off, as a small menu. */
function AdhanStateButton({ k }: { k: Prayer5 }) {
  const { t } = useTranslation();
  const adhan = usePrayerSettings((s) => s.adhan);
  const setPrayer = usePrayerSettings((s) => s.set);
  const mode = adhanMode(adhan, k);
  const Icon = MODE_ICON[mode];
  const name = t(`prayer.${k.toLowerCase()}`);
  const choose = async (m: AdhanMode) => {
    setPrayer({ adhan: { ...adhan, enabled: { ...adhan.enabled, [k]: m !== "off" }, silent: { ...adhan.silent, [k]: m === "silent" } } });
    if (m !== "off" && typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission();
    toast(t(`adhan.mode_${m}_toast`, { name }));
  };
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button
          type="button"
          aria-label={`${t("adhan.stateFor", { name })}: ${t(`adhan.mode_${mode}`)}`}
          className={`inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-2 ${mode === "off" ? "text-text-3" : "text-accent"}`}
        >
          <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className={MENU}>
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

export default function PrayerTimes() {
  const { t } = useTranslation();
  const { digits, lang, n } = useNumber();
  const clock = useSettings((s) => s.clock);
  const setCityOpen = useUi((s) => s.setCityOpen);
  const hijriOffset = usePrayerSettings((s) => s.hijriOffset);
  const { place, q: todayQ, nowMin, next } = usePrayerDay(15_000);
  const calc = useCalcParams(place);
  const remaining = useRemaining();
  const { hash } = useRouterLocation();
  const [calcOpen, setCalcOpen] = useState(hash === "#calc");
  const [moreOpen, setMoreOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [, bump] = useState(0); // re-render after the notification permission changes

  useEffect(() => {
    if (hash === "#calc") setCalcOpen(true);
    if (hash) requestAnimationFrame(() => document.querySelector(hash)?.scrollIntoView());
  }, [hash]);

  // The day shown in the list (today by default; arrows move a day at a time).
  const dayDate = place ? dateInZone(place.timezone, new Date(Date.now() + offset * 86_400_000)) : null;
  const dayQ = useTimings(place, offset === 0 ? null : dayDate);
  const q = offset === 0 ? todayQ : dayQ;
  const timings = q.data?.timings;
  const today = todayQ.data?.timings;

  const fmt = (v?: string) => (v ? formatClock(v, clock, digits, lang) : "—");
  const dayLabel = (() => {
    if (!dayDate) return "";
    const [dd, mm, yyyy] = dayDate.split("-").map(Number);
    let greg = dayDate;
    try {
      greg = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC", numberingSystem: digits }).format(Date.UTC(yyyy, mm - 1, dd));
    } catch {
      /* keep the raw date */
    }
    return `${greg} · ${hijriDate(dayDate, hijriOffset, lang, digits)}`;
  })();
  const friday = dayDate ? new Date(Date.UTC(+dayDate.slice(6), +dayDate.slice(3, 5) - 1, +dayDate.slice(0, 2))).getUTCDay() === 5 : false;
  const current = offset === 0 && today ? ([...SIX].filter((k) => k !== "Sunrise").reverse().find((k) => toMinutes(today[k]) <= nowMin) ?? null) : null;
  const ramadan = isRamadan();
  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;
  const arName = (k: string) => AR_NAMES[k as PrayerKey];

  return (
    <section className="page mx-auto max-w-[var(--w-list)]">
      <title>{`${t("nav.prayer")}${place ? ` · ${place.name}` : ""} | ${t("site.name")}`}</title>
      <meta name="description" content={t("prayer.metaDescription")} />
      <PageHeader title={t("nav.prayer")} />

      {!place && <EmptyLocation />}

      {place && (
        <>
          {/* 1. Location line: city, country, Change; the method underneath jumps to #calc. */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="min-w-0 text-[16px] font-medium text-text">
              <MapPin size={18} strokeWidth={1.5} className="me-1.5 inline align-[-3px] text-accent" aria-hidden="true" />
              {place.name}
              {place.country && <span className="font-normal text-text-2">, {place.country}</span>}
            </p>
            <Button variant="ghost" size="sm" onClick={() => setCityOpen(true)}>
              {t("prayer.change")}
            </Button>
            <a href="#calc" onClick={() => setCalcOpen(true)} className="w-full text-[14px] text-text-3 hover:text-accent hover:underline">
              {methodName(calc.method, lang)}
            </a>
          </div>

          {todayQ.isError && !todayQ.data && (
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[var(--r-md)] border border-border bg-surface p-4" role="alert">
              <p className="flex-1 text-text">{t("prayer.error")}</p>
              <Button size="sm" onClick={() => todayQ.refetch()}>
                {t("common.retry")}
              </Button>
            </div>
          )}

          {/* 2. Next prayer hero. */}
          <section className="card mt-5 p-4 md:p-5" aria-labelledby="next-h">
            <CardLabel icon={Clock}>{t("home.nextPrayer")}</CardLabel>
            {next && today ? (
              <>
                <div className="mt-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                  <div>
                    <p id="next-h" className="text-[28px] font-semibold leading-tight text-text" aria-live="polite">
                      {t(`prayer.${next.key.toLowerCase()}`)}
                      {lang !== "ar" && (
                        <span className="ms-2 font-naskh text-[20px] font-normal text-text-2" lang="ar">
                          {arName(next.key)}
                        </span>
                      )}
                    </p>
                    <p className="text-[48px] font-semibold leading-none tabular-nums text-text">{fmt(today[next.key])}</p>
                  </div>
                  <p className="text-[16px] text-text-2">{next.minutesLeft < 10 ? <Countdown timings={today} tz={place.timezone} className="text-[20px] text-text" /> : remaining(next.minutesLeft)}</p>
                </div>
                {ramadan && (
                  <p className="mt-2 text-[15px] text-accent">
                    {toMinutes(today.Fajr) <= nowMin && nowMin < toMinutes(today.Maghrib)
                      ? t("prayer.iftarAt", { time: fmt(today.Maghrib) })
                      : t("prayer.suhoorAt", { time: fmt(today.Fajr) })}
                  </p>
                )}
                <DayLine timings={today} now={nowMin} current={current} />
                <p className="sr-only">
                  {current ? t("prayer.srNow", { a: t(`prayer.${current.toLowerCase()}`), b: t(`prayer.${next.key.toLowerCase()}`), d: remaining(next.minutesLeft) }) : remaining(next.minutesLeft)}
                </p>
              </>
            ) : (
              <div className="mt-2 space-y-2" aria-hidden="true">
                <div className="skeleton h-8 w-32" />
                <div className="skeleton h-12 w-40" />
              </div>
            )}
          </section>

          {/* 3. Day selector. */}
          <div className="mt-8 flex items-center gap-1">
            <button type="button" onClick={() => setOffset((o) => o - 1)} aria-label={t("prayer.prevDay")} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-2 hover:bg-surface-2">
              <Prev size={20} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <p className="min-w-0 flex-1 truncate text-center text-[15px] font-medium text-text" aria-live="polite">
              {dayLabel}
            </p>
            <button type="button" onClick={() => setOffset((o) => o + 1)} aria-label={t("prayer.nextDay")} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-2 hover:bg-surface-2">
              <Next size={20} strokeWidth={1.5} aria-hidden="true" />
            </button>
            {offset !== 0 && (
              <Button variant="ghost" size="sm" onClick={() => setOffset(0)}>
                {t("prayer.today")}
              </Button>
            )}
          </div>

          {/* 4. The day's times: one grouped list, 60px rows. Words, not only colour, mark each state. */}
          <ol className="mt-2 overflow-hidden rounded-[var(--r-md)] border border-border bg-surface">
            {SIX.map((k) => {
              const time = timings?.[k];
              const isCurrent = current === k;
              const isNext = offset === 0 && next?.key === k && !isCurrent;
              const passed = offset === 0 && !!time && toMinutes(time) <= nowMin && !isCurrent;
              const Icon = ICONS[k];
              const label = k === "Dhuhr" && friday ? t("prayer.jumuah") : t(`prayer.${k.toLowerCase()}`);
              return (
                <li
                  key={k}
                  aria-current={isCurrent ? "time" : undefined}
                  className={`flex min-h-[60px] items-center gap-3 border-b border-border ps-4 pe-2 last:border-b-0 ${isCurrent ? "bg-accent-tint" : ""}`}
                >
                  <Icon size={20} strokeWidth={1.5} className={`shrink-0 ${isCurrent ? "text-accent" : "text-text-2"}`} aria-hidden="true" />
                  <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                    <span className={`text-[16px] ${isCurrent ? "font-semibold text-text" : "text-text"}`}>{label}</span>
                    {lang !== "ar" && (
                      <span className="font-naskh text-[15px] text-text-2" lang="ar">
                        {arName(k)}
                      </span>
                    )}
                    {isCurrent && <Badge>{t("prayer.now")}</Badge>}
                    {isNext && <Badge tone="neutral">{t("prayer.nextBadge")}</Badge>}
                  </span>
                  <span className={`text-[18px] font-medium tabular-nums ${passed ? "text-text-3" : "text-text"}`}>{time ? fmt(time) : <span className="skeleton inline-block h-5 w-14 align-middle" />}</span>
                  {k === "Sunrise" ? <span className="w-11" aria-hidden="true" /> : <AdhanStateButton k={k as Prayer5} />}
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            aria-controls="more-times"
            className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-[var(--r-md)] px-2 text-[15px] font-medium text-accent hover:bg-surface-2"
          >
            {t("prayer.moreTimes")}
            <ChevronDown size={18} strokeWidth={1.5} className={`transition-transform ${moreOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {moreOpen && (
            <dl id="more-times" className="mt-1 grid grid-cols-3 overflow-hidden rounded-[var(--r-md)] border border-border bg-surface">
              {(
                [
                  ["imsak", timings?.Imsak],
                  ["midnight", timings?.Midnight],
                  ["lastThird", timings?.Lastthird],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="border-e border-border px-4 py-3 last:border-e-0">
                  <dt className="text-[13px] text-text-2">{t(`prayer.${k}`)}</dt>
                  <dd className="mt-0.5 text-[17px] tabular-nums text-text">{fmt(v)}</dd>
                </div>
              ))}
            </dl>
          )}

          {/* 5. Tools. */}
          <ul className={`mt-8 ${TILE_GRID}`}>
            {[
              { to: "/prayer-times/calendar", icon: CalendarDays, label: t("prayer.monthly") },
              { to: "/prayer-times/qibla", icon: Compass, label: t("prayer.qibla") },
              ...(ramadan ? [{ to: "/prayer-times/calendar", icon: MoonStar, label: t("prayer.ramadanTable") }] : []),
            ].map((x) => (
              <TileCard key={x.to} to={x.to} icon={x.icon} title={x.label} compact />
            ))}
          </ul>

          {/* 7. Adhan. */}
          <section id="adhan" aria-labelledby="adhan-h" className="mt-10">
            <SectionHeader id="adhan-h" title={t("prayer.adhan")} />
            {typeof Notification !== "undefined" && Notification.permission !== "granted" && (
              <div className="card mt-3 flex flex-wrap items-center gap-3 p-4 md:p-5">
                <BellRing size={20} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
                <p className="min-w-[200px] flex-1 text-text">{Notification.permission === "denied" ? t("adhan.blockedNote") : t("adhan.permissionCard")}</p>
                {Notification.permission === "default" && (
                  <Button variant="primary" size="sm" onClick={() => void Notification.requestPermission().then(() => bump((x) => x + 1))}>
                    {t("adhan.allow")}
                  </Button>
                )}
              </div>
            )}
            <p className="mt-3 text-[14px] text-text-3">{t("adhan.honestNote")}</p>
            <div className="card mt-3 px-4 md:px-5 [&>div>*:last-child]:border-b-0">
              <AdhanSettings perPrayer={false} />
            </div>
          </section>

          {/* 6. Calculation. */}
          <section id="calc" aria-labelledby="calc-h" className="card mt-6 px-4 md:px-5">
            <h2 id="calc-h" className="m-0">
              <button
                type="button"
                className="flex min-h-16 w-full items-center justify-between gap-4 py-3 text-start"
                aria-expanded={calcOpen}
                aria-controls="calc-body"
                onClick={() => setCalcOpen((o) => !o)}
              >
                <span>
                  <span className="block text-[length:var(--fs-heading)] font-semibold">{t("prayer.calcSettings")}</span>
                  <span className="mt-0.5 block text-[14px] font-normal text-text-2">{t("prayer.methodLine", { name: methodName(calc.method, lang) })}</span>
                </span>
                <ChevronDown size={20} strokeWidth={1.5} className={`shrink-0 text-text-2 transition-transform ${calcOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
            </h2>
            {calcOpen && (
              <div id="calc-body" className="pb-6">
                <p className="text-[14px] leading-[1.7] text-text-3">{t("prayer.howCalculatedBody")}</p>
                <CalcSettings />
              </div>
            )}
          </section>
          <p className="mt-4 text-[13px] text-text-3">{t("prayer.privacyNote", { n: n(1) })}</p>
        </>
      )}
    </section>
  );
}
