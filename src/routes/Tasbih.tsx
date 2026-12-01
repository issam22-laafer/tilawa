import { useCallback, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Switch, TextToggle } from "@/components/ui/Controls";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { localDay, useTasbih } from "@/features/adhkar/store";
import { useNumber } from "@/lib/format";
import { haptic } from "@/lib/haptics";

/** Presets from the spec. */
const PRESETS = [
  { id: "subhanallah", ar: "سبحان الله", target: 33 },
  { id: "alhamdulillah", ar: "الحمد لله", target: 33 },
  { id: "allahuakbar", ar: "الله أكبر", target: 34 },
  { id: "astaghfirullah", ar: "أستغفر الله", target: 100 },
];

export default function Tasbih() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const s = useTasbih();
  const preset = PRESETS.find((p) => p.id === s.preset);
  const label = preset ? preset.ar : s.customLabel || t("tasbih.custom");
  const target = preset ? preset.target : s.customTarget;
  const reached = s.count >= target;
  const setIdx = PRESETS.findIndex((p) => p.id === s.preset);
  const inSet = setIdx >= 0 && setIdx < 3; // the 33/33/34 after-prayer set
  const advanceTimer = useRef<number | undefined>(undefined);

  const tap = useCallback(() => {
    const st = useTasbih.getState();
    st.tap();
    const now = st.count + 1;
    haptic(now === target ? "success" : "light");
    if (now === target && st.autoAdvance && inSet && setIdx < 2) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = window.setTimeout(() => useTasbih.getState().set({ preset: PRESETS[setIdx + 1].id, count: 0 }), 900);
    }
  }, [target, inSet, setIdx]);
  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  // Space / Enter / ↑ count from anywhere on the page (except while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable], [role=dialog]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " || e.key === "Enter" || e.key === "ArrowUp") {
        if (el.tagName === "BUTTON" && !el.hasAttribute("data-tap") && e.key !== "ArrowUp") return;
        e.preventDefault();
        if (!e.repeat) tap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap]);

  // Keep the screen on while counting.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const get = () => {
      if (document.visibilityState === "visible" && "wakeLock" in navigator)
        navigator.wakeLock.request("screen").then((l) => (lock = l)).catch(() => {});
    };
    get();
    document.addEventListener("visibilitychange", get);
    return () => {
      document.removeEventListener("visibilitychange", get);
      void lock?.release().catch(() => {});
    };
  }, []);

  const resetWithUndo = () => {
    const before = s.count;
    if (!before) return;
    s.reset();
    toast(t("tasbih.resetDone"), { action: { label: t("common.undo"), run: () => useTasbih.getState().set({ count: before }) } });
  };

  const days = Object.entries(s.history)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 14);
  const fmtDay = (d: string) =>
    new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
      new Date(`${d}T00:00:00Z`),
    );

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("tasbih.title")} | ${t("site.name")}`}</title>
      <p className="crumb text-[14px]">
        <Link to="/adhkar" className="link text-muted">
          {t("nav.adhkar")}
        </Link>
      </p>
      <h1 className="mt-4 font-display text-[26px] font-bold">{t("tasbih.title")}</h1>

      <TextToggle<string>
        className="mt-6 text-[15px]"
        label={t("tasbih.presets")}
        value={s.preset}
        onChange={(v) => s.set({ preset: v, count: 0 })}
        options={[
          ...PRESETS.map((p) => ({ value: p.id, label: `${p.ar} ${n(p.target)}` })),
          { value: "custom", label: t("tasbih.custom") },
        ]}
      />
      {s.preset === "custom" && (
        <div className="mt-4 flex flex-wrap gap-6">
          <input
            className="field max-w-[260px]"
            placeholder={t("tasbih.customLabel")}
            aria-label={t("tasbih.customLabel")}
            value={s.customLabel}
            onChange={(e) => s.set({ customLabel: e.target.value })}
          />
          <input
            type="number"
            min={1}
            max={10000}
            className="field w-28"
            aria-label={t("tasbih.target")}
            value={s.customTarget}
            onChange={(e) => s.set({ customTarget: Math.max(1, Number(e.target.value) || 1) })}
          />
        </div>
      )}

      {inSet && (
        <div className="mt-4 max-w-[420px] border-y border-rule">
          <Switch checked={s.autoAdvance} onChange={(v) => s.set({ autoAdvance: v })} label={t("tasbih.autoAdvance")} hint={t("tasbih.autoAdvanceHint")} />
        </div>
      )}

      <button
        type="button"
        data-tap
        onClick={tap}
        className="mt-6 flex min-h-[60vh] w-full select-none flex-col items-center justify-center rounded-[12px] border-2 border-line transition-colors active:bg-ink/[.04]"
        aria-label={t("tasbih.tap", { label, n: n(s.count) })}
        style={{ touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
      >
        <span className="font-display text-[22px] font-bold text-ink">{label}</span>
        {/* Ring fills with accent toward the target; full accent once reached. */}
        <span className={`relative mt-4 flex h-[min(62vw,280px)] w-[min(62vw,280px)] flex-col items-center justify-center rounded-full ${reached ? "tint" : ""}`}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="47" fill="none" stroke="var(--line)" strokeWidth="1.2" />
            <circle
              cx="50"
              cy="50"
              r="47"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 47}
              strokeDashoffset={2 * Math.PI * 47 * (1 - Math.min(1, s.count / Math.max(1, target)))}
              className="transition-[stroke-dashoffset] duration-200 motion-reduce:transition-none"
            />
          </svg>
          <span className={`relative font-display text-[96px] font-bold leading-none tabular-nums sm:text-[120px] ${reached ? "text-accent" : "text-ink"}`} aria-live="polite">
            {n(s.count)}
          </span>
          <span className={`relative mt-2 text-[15px] ${reached ? "font-semibold text-accent" : "text-muted"}`}>
            {reached ? t("tasbih.reached") : `/ ${n(target)}`}
          </span>
        </span>
        <span className="mt-6 hidden text-[13px] text-muted pointer-fine:block">{t("tasbih.keysHint")}</span>
      </button>
      <div className="mt-4">
        <Button variant="danger" size="sm" icon={<RotateCcw size={16} strokeWidth={1.6} />} disabled={!s.count} onClick={resetWithUndo}>
          {t("tasbih.reset")}
        </Button>
      </div>

      <h2 className="mt-[72px] font-display text-[24px] font-bold">{t("tasbih.history")}</h2>
      {days.length === 0 ? (
        <p className="mt-3 text-muted">{t("tasbih.noHistory")}</p>
      ) : (
        <ul className="mt-4 max-w-[520px]">
          {days.map(([d, total]) => (
            <li key={d} className={`flex justify-between border-b border-rule py-3 ${d === localDay() ? "text-accent" : ""}`}>
              <span>{fmtDay(d)}</span>
              <span className="tabular-nums">{n(total)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
