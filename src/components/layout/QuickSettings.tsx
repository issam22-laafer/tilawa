import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui/Sheet";
import { Field, Slider, TextToggle } from "@/components/ui/Controls";
import { Fwd } from "@/components/ui/Fwd";
import { QURAN_FONT_FAMILY, useSettings, type DigitPref, type Lang, type QuranFont, type Theme } from "@/features/settings/store";
import { useNumber, ayahNumber } from "@/lib/format";
import { LANGS } from "./Header";

/** Digit-style options with live examples, shared by this panel and /settings. */
export function useDigitOptions() {
  const { t } = useTranslation();
  return [
    { value: "auto" as DigitPref, label: t("settings.digitsAuto") },
    { value: "arab" as DigitPref, label: t("settings.digitsEastern") },
    { value: "latn" as DigitPref, label: t("settings.digitsWestern") },
  ];
}

/** Header gear → the most-used preferences in one panel; everything else lives on /settings. */
export function QuickSettings({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { n, s: digitsOf } = useNumber();
  const s = useSettings();
  const digitOptions = useDigitOptions();

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t("nav.settings")}>
      <Field label={t("footer.language")}>
        <TextToggle<Lang> label={t("footer.language")} value={s.lang} onChange={s.setLang} options={LANGS.map((l) => ({ value: l.code, label: l.label }))} />
      </Field>
      <Field label={t("settings.theme")}>
        <TextToggle<Theme>
          label={t("settings.theme")}
          value={s.theme}
          onChange={s.setTheme}
          options={[
            { value: "light", label: t("settings.light") },
            { value: "dark", label: t("settings.dark") },
            { value: "system", label: t("settings.system") },
          ]}
        />
      </Field>
      <Field label={t("settings.digits")}>
        <TextToggle<DigitPref> label={t("settings.digits")} value={s.digits} onChange={s.setDigits} options={digitOptions} />
        <p className="mt-2 text-[13px] text-muted">{t("settings.digitsPreview", { example: digitsOf("12:24 · 114") })}</p>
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
      <Field label={t("settings.quranFont")}>
        <TextToggle<QuranFont>
          label={t("settings.quranFont")}
          value={s.quranFont}
          onChange={(v) => s.set({ quranFont: v })}
          options={[
            { value: "amiri-quran", label: "Amiri Quran" },
            { value: "amiri", label: "Amiri" },
          ]}
        />
      </Field>
      <Field label={`${t("settings.quranSize")} · ${n(s.quranSize)}`}>
        <Slider
          label={t("settings.quranSize")}
          value={s.quranSize}
          min={24}
          max={48}
          step={2}
          onChange={(v) => s.set({ quranSize: v })}
          dir={s.lang === "ar" ? "rtl" : "ltr"}
        />
        {/* Size preview uses the ayah-number marker only — no Quran text typed by hand. */}
        <p className="mt-3 text-center text-accent" style={{ fontFamily: QURAN_FONT_FAMILY[s.quranFont], fontSize: s.quranSize, lineHeight: 1.6 }} aria-hidden="true">
          ﴿{ayahNumber(1)}﴾
        </p>
      </Field>
      <p className="pt-5 text-[15px]">
        <Link to="/settings" className="link" onClick={() => onOpenChange(false)}>
          {t("settings.all")}
          <Fwd />
        </Link>
      </p>
      <p className="mt-2 text-[13px] text-muted">{t("library.localOnly")}</p>
    </Sheet>
  );
}
