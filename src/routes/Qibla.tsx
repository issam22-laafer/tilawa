import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLocation } from "@/features/prayer/locationStore";
import { LocationPrompt } from "@/features/home/PrayerRow";
import { qiblaBearing } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";

type OrientationEventWithCompass = DeviceOrientationEvent & { webkitCompassHeading?: number };
type PermissionFn = () => Promise<"granted" | "denied">;

export default function Qibla() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const place = useLocation((s) => s.current);
  const [heading, setHeading] = useState<number | null>(null);
  const [state, setState] = useState<"off" | "on" | "denied" | "unsupported">("off");
  const bearing = place ? qiblaBearing(place.lat, place.lng) : 0;
  const hasSensor = typeof window !== "undefined" && "DeviceOrientationEvent" in window;

  useEffect(() => {
    if (state !== "on") return;
    const onOrient = (e: Event) => {
      const ev = e as OrientationEventWithCompass;
      if (typeof ev.webkitCompassHeading === "number") setHeading(ev.webkitCompassHeading);
      else if (ev.absolute && ev.alpha != null) setHeading((360 - ev.alpha) % 360);
    };
    window.addEventListener("deviceorientationabsolute", onOrient);
    window.addEventListener("deviceorientation", onOrient);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onOrient);
      window.removeEventListener("deviceorientation", onOrient);
    };
  }, [state]);

  async function enable() {
    if (!hasSensor) return setState("unsupported");
    // iOS 13+ requires an explicit permission request from a user gesture.
    const req = (DeviceOrientationEvent as unknown as { requestPermission?: PermissionFn }).requestPermission;
    if (req) {
      try {
        setState((await req()) === "granted" ? "on" : "denied");
      } catch {
        setState("denied");
      }
    } else setState("on");
  }

  // Needle angle: qibla relative to where the phone points; without a compass, relative to north.
  const needle = heading == null ? bearing : (bearing - heading + 360) % 360;
  const aligned = heading != null && (needle < 4 || needle > 356);

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("prayer.qibla")} | ${t("site.name")}`}</title>
      <p className="crumb text-[14px]">
        <Link to="/prayer-times" className="link text-muted">
          {t("nav.prayer")}
        </Link>
      </p>
      <h1 className="mt-4 font-display text-[26px] font-bold">{t("prayer.qibla")}</h1>

      {!place && <LocationPrompt />}

      {place && (
        <div className="mt-10 flex flex-col items-center text-center">
          <svg viewBox="0 0 200 200" className="h-[260px] w-[260px]" role="img" aria-label={t("qibla.aria", { n: n(Math.round(bearing)) })}>
            <circle cx="100" cy="100" r="92" fill="none" stroke="var(--rule)" strokeWidth="1" />
            {/* North tick rotates with the phone when the compass is on. */}
            <g transform={`rotate(${heading == null ? 0 : -heading} 100 100)`}>
              <line x1="100" y1="8" x2="100" y2="20" stroke="var(--muted)" strokeWidth="1.5" />
              <text x="100" y="34" textAnchor="middle" fontSize="11" fill="var(--muted)">
                {t("qibla.north")}
              </text>
            </g>
            <g transform={`rotate(${needle} 100 100)`}>
              <line x1="100" y1="100" x2="100" y2="22" stroke={aligned ? "var(--accent)" : "var(--ink)"} strokeWidth="1.6" />
              <path d="M100 14 L94 28 L106 28 Z" fill="var(--accent)" />
            </g>
            <circle cx="100" cy="100" r="3" fill="var(--ink)" />
          </svg>

          <p className="mt-6 font-display text-[30px] font-bold text-accent">{t("qibla.degrees", { n: n(Math.round(bearing)) })}</p>
          <p className="mt-1 text-[14px] text-muted">{t("qibla.fromNorth", { place: place.name })}</p>

          <div className="mt-6 text-[15px]">
            {state === "off" && hasSensor && (
              <button type="button" className="link" onClick={enable}>
                {t("qibla.enableCompass")}
              </button>
            )}
            {state === "on" && heading == null && (
              <p className="text-muted">
                {t("qibla.waiting")}
                <br />
                {t("qibla.desktop")}
              </p>
            )}
            {state === "on" && heading != null && <p className={aligned ? "text-accent" : "text-muted"}>{aligned ? t("qibla.aligned") : t("qibla.turn")}</p>}
            {state === "denied" && <p className="text-error">{t("qibla.denied")}</p>}
            {(state === "unsupported" || !hasSensor) && <p className="text-muted">{t("qibla.desktop")}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
