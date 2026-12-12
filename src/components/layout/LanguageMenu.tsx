import { useTranslation } from "react-i18next";
import { Check, Languages } from "lucide-react";
import * as Menu from "@/components/ui/dropdown";
import { MENU, MENU_ITEM } from "@/components/ui/menuStyle";
import { useSettings, type Lang } from "@/features/settings/store";
import { LANGS } from "./Header";

/** What the trigger shows for the current language: short enough for the app bar. */
const SHORT: Record<Lang, string> = { ar: "ع", en: "EN", fr: "FR" };
/** «ع» in the Arabic face (the UI face has no Arabic and drew it as a Latin look-alike). */
const shortClass = (l: Lang) => (l === "ar" ? "text-[16px] font-bold" : "font-ui text-[13px] font-semibold");

/** The language switcher of the top bars: the current language on a pill, the three languages in a menu. */
export function LanguageMenu({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);
  const current = LANGS.find((l) => l.code === lang)!;
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button
          type="button"
          aria-label={`${t("footer.language")}: ${current.label}`}
          title={t("footer.language")}
          className={`press inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2.5 text-text-2 hover:bg-[color-mix(in_oklab,var(--text)_6%,transparent)] hover:text-text ${className}`}
        >
          <Languages size={20} strokeWidth={1.6} aria-hidden="true" />
          <span className={`leading-none ${shortClass(lang)}`} lang={lang} aria-hidden="true">
            {SHORT[lang]}
          </span>
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className={`${MENU} !min-w-44`}>
          <Menu.RadioGroup value={lang} onValueChange={(v) => setLang(v as Lang)}>
            {LANGS.map((l) => (
              <Menu.RadioItem key={l.code} value={l.code} className={MENU_ITEM} lang={l.code}>
                <span className={`w-6 text-center text-text-2 ${shortClass(l.code)}`}>{SHORT[l.code]}</span>
                <span className="flex-1">{l.label}</span>
                <Menu.ItemIndicator>
                  <Check size={18} strokeWidth={2} className="!text-accent" />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
