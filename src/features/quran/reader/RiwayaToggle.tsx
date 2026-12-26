import { useTranslation } from "react-i18next";
import { TextToggle } from "@/components/ui/Controls";
import { useSettings, type Riwaya } from "@/features/settings/store";
import { loadWarsh } from "@/lib/warsh";

/** The riwayah of the text in the reader: in the settings, and in the reader's display panel. */
export function RiwayaToggle() {
  const { t } = useTranslation();
  const s = useSettings();
  return (
    <TextToggle<Riwaya>
      label={t("reader.riwaya")}
      value={s.riwaya}
      onChange={(riwaya) => {
        // The text is fetched now, to be there offline.
        s.set({ riwaya });
        if (riwaya === "warsh") void loadWarsh().catch(() => {});
      }}
      options={[
        { value: "hafs", label: t("reader.riwaya_hafs") },
        { value: "warsh", label: t("reader.riwaya_warsh") },
      ]}
    />
  );
}
