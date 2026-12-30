import { useTranslation } from "react-i18next";
import { Field, Select, Stepper, TextToggle } from "@/components/ui/Controls";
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
        {place?.countryCode?.toUpperCase() === "FR" && <p className="mt-2 text-[13px] text-muted">{t("prayer.methodFrance")}</p>}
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
        {/* Buttons, not a typed number: phone keypads have no minus sign. */}
        <p className="-mt-1 mb-2 text-[13px] text-muted">{t("prayer.tuneHint")}</p>
        <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {tuneKeys.map((k) => (
            <div key={k} className="flex items-center justify-between gap-3">
              <span className="text-[15px]">{t(`prayer.${k.toLowerCase()}`)}</span>
              <Stepper
                label={`${t("prayer.tune")} — ${t(`prayer.${k.toLowerCase()}`)}`}
                min={-30}
                max={30}
                value={p.tune[k]}
                onChange={(v) => p.set({ tune: { ...usePrayerSettings.getState().tune, [k]: v } })}
                format={(v) => (v ? `\u200e${v > 0 ? "+" : "−"}${n(Math.abs(v))}` : n(0))}
              />
            </div>
          ))}
        </div>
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
