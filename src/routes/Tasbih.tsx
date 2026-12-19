import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, RotateCcw, Undo2, Vibrate, VibrateOff, Volume2, VolumeX } from "lucide-react";
import { Stepper, Switch } from "@/components/ui/Controls";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { addDays } from "@/features/library/khatma";
import { localDay, useTasbih } from "@/features/adhkar/store";
import { useSettings } from "@/features/settings/store";
import { useNumber } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { BackLink, PageHeader, SectionHeader } from "@/components/ui/Page";

/** Presets: the first three are the after-prayer sequence (33 · 33 · 34). */
const PRESETS = [
  { id: "subhanallah", ar: "سبحان الله", target: 33 },
  { id: "alhamdulillah", ar: "الحمد لله", target: 33 },
  { id: "allahuakbar", ar: "الله أكبر", target: 34 },
  { id: "tahlil", ar: "لا إله إلا الله", target: 100 },
  { id: "astaghfirullah", ar: "أستغفر الله", target: 100 },
  { id: "salawat", ar: "اللهم صلِّ على محمد ﷺ", target: 100 },
];

let audio: AudioContext | null = null;
/** A soft, short click (Web Audio, no file). */
function click() {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.06, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.05);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.05);
  } catch {
    /* no audio */
  }
}

export default function Tasbih() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const s = useTasbih();
  const haptics = useSettings((x) => x.haptics);
  const setSettings = useSettings((x) => x.set);
  const [customOpen, setCustomOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const preset = PRESETS.find((p) => p.id === s.preset);
  const label = preset ? preset.ar : s.customLabel || t("tasbih.custom");
  const target = s.noTarget ? 0 : preset ? preset.target : s.customTarget;
  const reached = target > 0 && s.count >= target;
  const setIdx = PRESETS.findIndex((p) => p.id === s.preset);
  const inSet = setIdx >= 0 && setIdx < 3;
  const advanceTimer = useRef<number | undefined>(undefined);
  const [announce, setAnnounce] = useState("");

  const tap = useCallback(() => {
    const st = useTasbih.getState();
    st.tap();
    if (st.sound) click();
    const now = st.count + 1;
    haptic(target && now === target ? "success" : "light");
    if (target && now === target && st.autoAdvance && inSet && setIdx < 2) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = window.setTimeout(() => {
        useTasbih.getState().set({ preset: PRESETS[setIdx + 1].id, count: 0 });
        setAnnounce(t("tasbih.nowSaying", { label: PRESETS[setIdx + 1].ar }));
      }, 900);
    }
  }, [target, inSet, setIdx, t]);
  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  const askReset = () => (s.count > 10 ? setConfirmReset(true) : s.reset());

  // Space / Enter count, Backspace undoes, R resets (except while typing or in a dialog).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable], [role=dialog]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " || e.key === "Enter") {
        if (el.tagName === "BUTTON" && !el.hasAttribute("data-tap")) return;
        e.preventDefault();
        if (!e.repeat) tap();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        useTasbih.getState().undo();
      } else if (e.key.toLowerCase() === "r") askReset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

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

  // Seven days, oldest first (time runs in the reading direction).
  const today = localDay();
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const max = Math.max(1, ...week.map((d) => s.history[d] ?? 0));
  const weekday = (d: string) => new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const R = 112;
  const C = 2 * Math.PI * R;

  return (
    <section className="page mx-auto max-w-[var(--w-reading)]">
      <title>{`${t("tasbih.title")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("tasbih.metaDescription")} />
      <BackLink to="/adhkar" label={t("nav.adhkar")} />
      <PageHeader title={t("tasbih.title")} />

      <ChipRow label={t("tasbih.presets")} className="mt-4 -mx-4 px-4">
        {PRESETS.map((p) => (
          <Chip key={p.id} role="radio" selected={s.preset === p.id} onClick={() => s.set({ preset: p.id, count: 0 })}>
            <span lang="ar">{p.ar}</span> · {n(p.target)}
          </Chip>
        ))}
        <Chip role="radio" selected={s.preset === "custom"} onClick={() => setCustomOpen(true)}>
          <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
          {s.customLabel && s.preset === "custom" ? s.customLabel : t("tasbih.custom")}
        </Chip>
      </ChipRow>

      <div className="mt-2 divide-y divide-border">
        <Switch checked={s.autoAdvance} onChange={(v) => s.set({ autoAdvance: v, ...(v && !inSet ? { preset: PRESETS[0].id, count: 0 } : {}) })} label={t("tasbih.afterPrayer")} />
        <Switch checked={!!s.noTarget} onChange={(v) => s.set({ noTarget: v })} label={t("tasbih.noTarget")} />
      </div>

      {/* The counter: the whole area around the circle counts too. */}
      <button
        type="button"
        data-tap
        onClick={tap}
        className="mt-4 flex min-h-[52vh] w-full select-none flex-col items-center justify-center rounded-[var(--r-md)]"
        aria-label={t("tasbih.tap", { label, n: n(s.count) })}
        style={{ touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
      >
        <span className="font-naskh text-[24px] text-text" lang="ar" dir="rtl">
          {label}
        </span>
        <span className="relative mt-4 flex h-[240px] w-[240px] flex-col items-center justify-center rounded-full bg-surface transition-transform duration-[var(--dur-press)] active:scale-[.97]">
          <svg viewBox="0 0 240 240" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="120" cy="120" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="8" />
            {target > 0 && (
              <circle
                cx="120"
                cy="120"
                r={R}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - Math.min(1, s.count / target))}
                className="transition-[stroke-dashoffset] duration-[var(--dur-fast)]"
              />
            )}
          </svg>
          <span className={`relative text-[64px] font-semibold leading-none tabular-nums ${reached ? "text-accent" : "text-text"}`}>{n(s.count)}</span>
          <span className={`relative mt-2 text-[15px] ${reached ? "font-semibold text-accent" : "text-text-2"}`}>
            {target ? (reached ? t("tasbih.reached") : t("common.outOf", { n: n(target) })) : t("tasbih.free")}
          </span>
        </span>
        <span className="mt-6 hidden text-[13px] text-text-3 pointer-fine:block">{t("tasbih.keysHint")}</span>
      </button>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* Controls: Reset, Undo last, Sound, Vibration. */}
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button variant="secondary" size="sm" icon={<RotateCcw size={16} strokeWidth={1.5} />} disabled={!s.count} onClick={askReset}>
          {t("tasbih.reset")}
        </Button>
        <Button variant="secondary" size="sm" icon={<Undo2 size={16} strokeWidth={1.5} />} disabled={!s.count} onClick={s.undo}>
          {t("tasbih.undo")}
        </Button>
        <Button variant={s.sound ? "tonal" : "secondary"} size="sm" aria-pressed={!!s.sound} icon={s.sound ? <Volume2 size={16} strokeWidth={1.5} /> : <VolumeX size={16} strokeWidth={1.5} />} onClick={() => s.set({ sound: !s.sound })}>
          {t("tasbih.sound")}
        </Button>
        <Button variant={haptics ? "tonal" : "secondary"} size="sm" aria-pressed={haptics} icon={haptics ? <Vibrate size={16} strokeWidth={1.5} /> : <VibrateOff size={16} strokeWidth={1.5} />} onClick={() => setSettings({ haptics: !haptics })}>
          {t("tasbih.vibration")}
        </Button>
      </div>

      <SectionHeader className="mt-14 md:mt-20" title={t("tasbih.today")} />
      <p className="text-[15px] text-text-2">{t("adhkar.tasbihToday", { n: n(s.history[today] ?? 0) })}</p>
      <ol className="mt-4 grid grid-cols-7 items-end gap-2" aria-label={t("tasbih.week")}>
        {week.map((d) => {
          const v = s.history[d] ?? 0;
          return (
            <li key={d} className="flex flex-col items-center gap-1">
              <span className="text-[13px] tabular-nums text-text-2">{n(v)}</span>
              <span className="flex h-20 w-full items-end justify-center">
                <span className={`block w-full max-w-8 rounded-t-[4px] ${d === today ? "bg-accent" : "bg-surface-3"}`} style={{ height: `${Math.max(4, (v / max) * 100)}%` }} aria-hidden="true" />
              </span>
              <span className={`text-[13px] ${d === today ? "font-semibold text-text" : "text-text-3"}`}>{weekday(d)}</span>
            </li>
          );
        })}
      </ol>

      <Sheet
        open={customOpen}
        onOpenChange={setCustomOpen}
        variant="center"
        title={t("tasbih.custom")}
        footer={
          <div className="flex justify-end">
            <Button
              variant="primary"
              onClick={() => {
                s.set({ preset: "custom", count: 0 });
                setCustomOpen(false);
              }}
            >
              {t("common.save")}
            </Button>
          </div>
        }
      >
        <label className="block text-[14px] font-medium text-text-2" htmlFor="custom-dhikr">
          {t("tasbih.customLabel")}
        </label>
        <input id="custom-dhikr" data-autofocus dir="auto" className="input mt-2 w-full" value={s.customLabel} onChange={(e) => s.set({ customLabel: e.target.value })} />
        <p className="mt-4 mb-2 text-[14px] font-medium text-text-2">{t("tasbih.target")}</p>
        <Stepper label={t("tasbih.target")} value={s.customTarget} min={1} max={1000} onChange={(v) => s.set({ customTarget: v })} format={n} />
      </Sheet>
      <ConfirmSheet
        open={confirmReset}
        onOpenChange={setConfirmReset}
        danger
        title={t("tasbih.reset")}
        confirmLabel={t("tasbih.reset")}
        onConfirm={() => {
          s.reset();
          setConfirmReset(false);
        }}
      >
        {t("tasbih.resetConfirm", { n: n(s.count) })}
      </ConfirmSheet>
    </section>
  );
}
