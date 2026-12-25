import { useTranslation } from "react-i18next";
import { Switch } from "@/components/ui/Controls";
import { useSettings } from "@/features/settings/store";

/** Tasmee' by voice also checks how words are pronounced: in its introduction, the memorization panel and the settings. */
export function SoundsSwitch() {
  const { t } = useTranslation();
  const on = useSettings((s) => s.reciteSounds);
  const set = useSettings((s) => s.set);
  return <Switch checked={on} onChange={(v) => set({ reciteSounds: v })} label={t("recite.sounds")} hint={t("recite.soundsHint")} />;
}
