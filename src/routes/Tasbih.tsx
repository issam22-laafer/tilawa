import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { TextToggle } from "@/components/ui/Controls";
import { localDay, useTasbih } from "@/features/adhkar/store";
import { useNumber } from "@/lib/format";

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
      <p className="text-[14px]">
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

      <button
        type="button"
        onClick={() => {
          s.tap();
          navigator.vibrate?.(s.count + 1 === target ? [40, 50, 40] : 10);
        }}
        className="mt-8 flex min-h-[50vh] w-full select-none flex-col items-center justify-center border-y border-rule md:min-h-[420px]"
        aria-label={t("tasbih.tap", { label, n: n(s.count) })}
        style={{ touchAction: "manipulation" }}
      >
        <span className="font-display text-[22px] font-bold text-muted">{label}</span>
        <span className={`font-display text-[120px] font-bold leading-none tabular-nums ${reached ? "text-accent" : "text-ink"}`} aria-live="polite">
          {n(s.count)}
        </span>
        <span className={`mt-2 text-[15px] ${reached ? "text-accent" : "text-muted"}`}>
          {reached ? t("tasbih.reached") : `/ ${n(target)}`}
        </span>
      </button>
      <p className="mt-4 flex gap-6 text-[15px]">
        <button type="button" className="link" onClick={s.reset}>
          {t("tasbih.reset")}
        </button>
      </p>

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
