import * as Popover from "@radix-ui/react-popover";
import { useState } from "react";
import { Settings } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Select, Slider, TextToggle } from "@/components/ui/Controls";
import { buttonClass } from "@/components/ui/Button";
import { QURAN_FONT_FAMILY, useSettings, type DigitPref, type Theme } from "@/features/settings/store";
import { useNumber, ayahNumber } from "@/lib/format";
import { LANGS } from "./Header";

/** Digit-style options with live examples, shared by /settings. */
export function useDigitOptions() {
  const { t } = useTranslation();
  return [
    { value: "auto" as DigitPref, label: t("settings.digitsAuto") },
    { value: "arab" as DigitPref, label: t("settings.digitsEastern") },
    { value: "latn" as DigitPref, label: t("settings.digitsWestern") },
  ];
}

/** Theme options in the order of the spec: Light, Sepia, Dark, Auto. */
export function useThemeOptions() {
  const { t } = useTranslation();
  return [
    { value: "light" as Theme, label: t("settings.light") },
    { value: "sepia" as Theme, label: t("settings.sepia") },
    { value: "dark" as Theme, label: t("settings.dark") },
    { value: "system" as Theme, label: t("settings.auto") },
  ];
}

/**
 * The rail's gear → a quick-settings popover: theme, language, Quran text size with a one-line preview,
 * then "All settings". Everything else lives on /settings.
 */
export function QuickSettings() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const s = useSettings();
  const themes = useThemeOptions();
  const [open, setOpen] = useState(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {/* An anchor (not asChild trigger): the icon button carries its own tooltip wrapper. */}
      <Popover.Anchor asChild>
        <span className="inline-flex">
          <IconButton label={t("nav.settings")} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
            <Settings size={20} strokeWidth={1.5} />
          </IconButton>
        </span>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="end"
          sideOffset={12}
          collisionPadding={12}
          className="z-50 w-[340px] rounded-[var(--r-md)] border border-border bg-surface p-4 shadow-1"
          aria-label={t("nav.settings")}
        >
          <p className="text-[length:var(--fs-heading)] font-semibold">{t("nav.settings")}</p>

          <p className="mt-4 mb-2 text-[14px] font-medium text-text-2">{t("settings.theme")}</p>
          <TextToggle<Theme> stretch label={t("settings.theme")} value={s.theme} onChange={s.setTheme} options={themes} className="w-full [&>div]:!flex [&>div]:!w-full [&_button]:flex-1" />

          <p className="mt-4 mb-2 text-[14px] font-medium text-text-2">{t("footer.language")}</p>
          <Select label={t("footer.language")} value={s.lang} onChange={s.setLang} options={LANGS.map((l) => ({ value: l.code, label: l.label }))} />

          <p className="mt-4 mb-1 flex justify-between text-[14px] font-medium text-text-2">
            <span>{t("settings.quranSize")}</span>
            <span className="tabular-nums">{n(s.quranSize)}</span>
          </p>
          <div className="flex items-center gap-3">
            <span className="text-[13px] text-text-3" aria-hidden="true">
              A
            </span>
            <Slider label={t("settings.quranSize")} value={s.quranSize} min={20} max={56} step={2} onChange={(v) => s.set({ quranSize: v })} dir={s.lang === "ar" ? "rtl" : "ltr"} />
            <span className="text-[20px] text-text-3" aria-hidden="true">
              A
            </span>
          </div>
          {/* Size preview uses the basmala-free ayah marker only: no Quran text typed by hand. */}
          <p
            className="mt-1 truncate text-center text-text"
            style={{ fontFamily: QURAN_FONT_FAMILY[s.quranFont], fontSize: Math.min(s.quranSize, 40), lineHeight: 1.7 }}
            lang="ar"
            dir="rtl"
            aria-hidden="true"
          >
            <span className="text-gold">﴿{ayahNumber(1)}﴾</span>
          </p>

          <Popover.Close asChild>
            <Link to="/settings" className={buttonClass("secondary", "md", "mt-4 w-full")}>
              {t("settings.all")}
            </Link>
          </Popover.Close>
          <p className="mt-3 text-center text-[13px] text-text-3">{t("library.localOnly")}</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
