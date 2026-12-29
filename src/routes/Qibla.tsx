import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { distanceKm } from "@/lib/cities";
import { haptic } from "@/lib/haptics";
import { useUi } from "@/components/ui/uiStore";
import { useTranslation } from "react-i18next";
import { useLocation } from "@/features/prayer/locationStore";
import { LocationPrompt } from "@/features/home/PrayerRow";
import { qiblaBearing } from "@/lib/api/prayer";
import { useNumber } from "@/lib/format";
import { BackLink, PageHeader } from "@/components/ui/Page";
import { Button } from "@/components/ui/Button";

type OrientationEventWithCompass = DeviceOrientationEvent & { webkitCompassHeading?: number };
type PermissionFn = () => Promise<"granted" | "denied">;

export default function Qibla() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const place = useLocation((s) => s.current);
  const setCityOpen = useUi((s) => s.setCityOpen);
  const [heading, setHeading] = useState<number | null>(null);
  const [state, setState] = useState<"off" | "on" | "denied" | "unsupported">("off");
  const bearing = place ? qiblaBearing(place.lat, place.lng) : 0;
  const hasSensor = typeof window !== "undefined" && "DeviceOrientationEvent" in window;

  useEffect(() => {
    if (state !== "on") return;
    const onOrient = (e: Event) => {
      const ev = e as OrientationEventWithCompass;
      // Where the top of the screen points: on a phone held sideways that is one of its long sides.
      const turned = screen.orientation?.angle ?? 0;
      if (typeof ev.webkitCompassHeading === "number") setHeading((ev.webkitCompassHeading + turned) % 360);
      else if (ev.absolute && ev.alpha != null) setHeading((360 - ev.alpha + turned) % 360);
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

  // The ring rotates with the phone (north follows the real north); the Kaaba marker sits on it at the bearing.
  const ring = heading == null ? 0 : -heading;
  const rel = heading == null ? bearing : (bearing - heading + 360) % 360;
  const aligned = heading != null && (rel <= 3 || rel >= 357);
  const km = place ? Math.round(distanceKm(place.lat, place.lng, 21.4225, 39.8262) / 10) * 10 : 0;
  // A short pulse when the phone comes in line with the Qibla.
  const wasAligned = useRef(false);
  useEffect(() => {
    if (aligned && !wasAligned.current) haptic("success");
    wasAligned.current = aligned;
  }, [aligned]);
  // Unstable readings (big swings between events): suggest calibrating.
  const [unstable, setUnstable] = useState(false);
  const lastHeading = useRef<number | null>(null);
  const calm = useRef(0);
  useEffect(() => () => clearTimeout(calm.current), []);
  useEffect(() => {
    if (heading == null) return;
    const prev = lastHeading.current;
    lastHeading.current = heading;
    if (prev != null) {
      const d = Math.abs(((heading - prev + 540) % 360) - 180);
      if (d > 40) {
        setUnstable(true);
        clearTimeout(calm.current);
        calm.current = window.setTimeout(() => setUnstable(false), 8000);
      }
    }
  }, [heading]);

  const DIRS = [
    { a: 0, k: "qibla.n" },
    { a: 90, k: "qibla.e" },
    { a: 180, k: "qibla.s" },
    { a: 270, k: "qibla.w" },
  ];

  return (
    <section className="page mx-auto max-w-[var(--w-list)]">
      <title>{`${t("prayer.qibla")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("qibla.metaDescription")} />
      <BackLink to="/prayer-times" label={t("nav.prayer")} />
      <PageHeader title={t("prayer.qibla")} />

      {!place && <LocationPrompt />}

      {place && (
        <div className="mt-6 flex flex-col items-center text-center">
          <svg viewBox="0 0 200 200" className="aspect-square h-auto w-full max-w-[280px] md:max-w-[360px]" role="img" aria-label={t("qibla.aria", { n: n(Math.round(bearing)) })}>
            {/* Fixed marker: where the phone points. */}
            <path d="M100 2 L94 12 L106 12 Z" fill="var(--text)" />
            <g transform={`rotate(${ring} 100 100)`} style={{ transition: "transform 120ms linear" }}>
              <circle cx="100" cy="100" r="84" fill="var(--surface)" stroke={aligned ? "var(--accent)" : "var(--border-strong)"} strokeWidth={aligned ? 3 : 1.5} />
              {Array.from({ length: 72 }, (_, i) => (
                <line key={i} x1="100" y1="18" x2="100" y2={i % 18 === 0 ? 28 : i % 2 === 0 ? 23 : 21} stroke="var(--border-strong)" strokeWidth={i % 18 === 0 ? 1.5 : 0.75} transform={`rotate(${i * 5} 100 100)`} />
              ))}
              {/* Kaaba marker on the ring at the Qibla bearing, with the direction line. */}
              <g transform={`rotate(${bearing} 100 100)`}>
                <line x1="100" y1="100" x2="100" y2="54" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
                <rect x="93" y="9" width="14" height="14" rx="2" fill="var(--text)" />
                <rect x="93" y="12" width="14" height="2.5" fill="var(--gold)" />
              </g>
              {DIRS.map((d) => (
                // Kept upright on screen (counter-rotated) so ج and غ never read upside down; drawn over the Qibla line with a halo.
                <text
                  key={d.k}
                  x={100 + 60 * Math.sin((d.a * Math.PI) / 180)}
                  y={100 - 60 * Math.cos((d.a * Math.PI) / 180)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="11"
                  fontWeight={d.a === 0 ? 600 : 400}
                  fill={d.a === 0 ? "var(--text)" : "var(--text-2)"}
                  stroke="var(--surface)"
                  strokeWidth={3}
                  paintOrder="stroke"
                  transform={`rotate(${-ring} ${100 + 60 * Math.sin((d.a * Math.PI) / 180)} ${100 - 60 * Math.cos((d.a * Math.PI) / 180)})`}
                >
                  {t(d.k)}
                </text>
              ))}
            </g>
            <circle cx="100" cy="100" r="4" fill="var(--text)" />
          </svg>

          <p className="mt-6 text-[32px] font-semibold leading-none tabular-nums text-text">{t("qibla.degrees", { n: n(Math.round(bearing)) })}</p>
          <p className="mt-2 text-[15px] text-text-2">{t("qibla.distance", { n: n(km) })}</p>

          <div className="mt-6 min-h-12 text-[15px]" aria-live="polite">
            {state === "off" && hasSensor && (
              <Button variant="primary" onClick={enable}>
                {t("qibla.enableCompass")}
              </Button>
            )}
            {state === "on" && heading == null && <p className="text-text-2">{t("qibla.noCompass", { n: n(Math.round(bearing)) })}</p>}
            {state === "on" && heading != null && (
              <p className={aligned ? "text-[17px] font-semibold text-accent" : "text-text-2"}>{aligned ? t("qibla.aligned") : t("qibla.turn")}</p>
            )}
            {state === "on" && unstable && <p className="mt-2 text-[14px] text-text-3">{t("qibla.calibrate")}</p>}
            {state === "denied" && <p className="max-w-sm text-text-2">{t("qibla.deniedSoft")}</p>}
            {(state === "unsupported" || !hasSensor) && <p className="text-text-2">{t("qibla.noCompass", { n: n(Math.round(bearing)) })}</p>}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-[15px] text-text-2" data-section="prayer">
            <MapPin size={18} strokeWidth={1.5} className="text-accent" aria-hidden="true" />
            {place.name}
            <Button variant="ghost" size="sm" onClick={() => setCityOpen(true)}>
              {t("prayer.change")}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
