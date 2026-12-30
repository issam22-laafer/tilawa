import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui/Sheet";
import { Field, Slider, Switch } from "@/components/ui/Controls";
import { useNumber } from "@/lib/format";
import { translationOn, useHadithSettings } from "./store";

/** Reading options for hadith pages: translation, isnad contrast (where chains are shown), text size. */
export function HadithDisplaySheet({ open, onOpenChange, isnad = true }: { open: boolean; onOpenChange: (o: boolean) => void; isnad?: boolean }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const s = useHadithSettings();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t("hadith.display")}>
      <div className="border-b border-rule">
        <Switch checked={translationOn(s.showTranslation, lang)} onChange={(v) => s.set({ showTranslation: v })} label={t("hadith.showTranslation")} hint={t("hadith.showTranslationHint")} />
      </div>
      {isnad && (
        <div className="border-b border-rule">
          <Switch checked={s.showIsnad} onChange={(v) => s.set({ showIsnad: v })} label={t("hadith.showIsnad")} hint={t("hadith.showIsnadHint")} />
        </div>
      )}
      <Field label={`${t("hadith.textSize")} (${n(s.size)})`}>
        <Slider label={t("hadith.textSize")} value={s.size} min={16} max={30} step={1} onChange={(v) => s.set({ size: v })} dir={document.documentElement.dir as "rtl" | "ltr"} />
      </Field>
    </Sheet>
  );
}
