import { useTranslation } from "react-i18next";
import { Field, Select, TextToggle } from "@/components/ui/Controls";
import { useSettings, type DigitPref } from "@/features/settings/store";
import { METHOD_NAMES_AR, methodForCountry, methodName } from "@/lib/prayer/methods";
import { useNumber } from "@/lib/format";
import { useLocation } from "./locationStore";
import { usePrayerSettings, type Prayer5 } from "./prayerStore";

export function CalcSettings() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const p = usePrayerSettings();
  const place = useLocation((s) => s.current);
  const s = useSettings();
  const auto = methodForCountry(place?.countryCode);
  const ids = Object.keys(METHOD_NAMES_AR).map(Number);
  const tuneKeys: (Prayer5 | "Sunrise")[] = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];

  return (
    <div>
      <Field label={t("prayer.method")}>
        <Select<number>
          label={t("prayer.method")}
          value={p.method ?? -1}
          onChange={(v) => p.set({ method: v === -1 ? null : v })}
          options={[
            { value: -1, label: t("prayer.methodAuto", { name: methodName(auto, lang) }) },
            ...ids.map((id) => ({ value: id, label: methodName(id, lang) })),
          ]}
        />
      </Field>
      <Field label={t("prayer.asrMethod")}>
        <TextToggle<string>
          label={t("prayer.asrMethod")}
          value={p.school == null ? "auto" : String(p.school)}
          onChange={(v) => p.set({ school: v === "auto" ? null : (Number(v) as 0 | 1) })}
          options={[
            { value: "auto", label: t("prayer.auto") },
            { value: "0", label: t("prayer.schoolMajority") },
            { value: "1", label: t("prayer.schoolHanafi") },
          ]}
        />
      </Field>
      <Field label={t("prayer.highLat")}>
        <Select<number>
          label={t("prayer.highLat")}
          value={p.latitudeRule ?? 0}
          onChange={(v) => p.set({ latitudeRule: v === 0 ? null : (v as 1 | 2 | 3) })}
          options={[
            { value: 0, label: t("prayer.auto") },
            { value: 1, label: t("prayer.latMiddle") },
            { value: 2, label: t("prayer.latSeventh") },
            { value: 3, label: t("prayer.latAngle") },
          ]}
        />
      </Field>
      <Field label={t("prayer.tune")}>
        <div className="grid grid-cols-3 gap-x-6 gap-y-3 sm:grid-cols-6">
          {tuneKeys.map((k) => (
            <label key={k} className="text-[14px]">
              <span className="block text-muted">{t(`prayer.${k.toLowerCase()}`)}</span>
              <input
                type="number"
                min={-30}
                max={30}
                value={p.tune[k]}
                onChange={(e) =>
                  p.set({ tune: { ...p.tune, [k]: Math.max(-30, Math.min(30, Math.round(Number(e.target.value) || 0))) } })
                }
                className="w-full border-b border-ink bg-transparent py-1 outline-none focus:border-accent"
                aria-label={`${t("prayer.tune")} — ${t(`prayer.${k.toLowerCase()}`)}`}
              />
            </label>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-muted">{t("prayer.tuneHint")}</p>
      </Field>
      <Field label={t("prayer.hijriOffset")}>
        <TextToggle<number>
          label={t("prayer.hijriOffset")}
          value={p.hijriOffset}
          onChange={(v) => p.set({ hijriOffset: v })}
          options={[-2, -1, 0, 1, 2].map((v) => ({ value: v, label: <bdi dir="ltr">{v > 0 ? `+${n(v)}` : n(v)}</bdi> }))}
        />
      </Field>
      <Field label={t("prayer.clock")}>
        <TextToggle
          label={t("prayer.clock")}
          value={s.clock}
          onChange={(v) => s.set({ clock: v })}
          options={[
            { value: "24h", label: t("prayer.h24", { n: n(24) }) },
            { value: "12h", label: t("prayer.h12", { n: n(12) }) },
          ]}
        />
      </Field>
      <Field label={t("settings.digits")}>
        <TextToggle<DigitPref>
          label={t("settings.digits")}
          value={s.digits}
          onChange={s.setDigits}
          options={[
            { value: "auto", label: t("settings.digitsAuto") },
            { value: "arab", label: t("settings.digitsEastern") },
            { value: "latn", label: t("settings.digitsWestern") },
          ]}
        />
      </Field>
    </div>
  );
}
