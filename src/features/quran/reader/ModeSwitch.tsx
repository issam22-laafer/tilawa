import { AlignJustify, BookOpenText, Rows3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@/components/ui/Controls";
import type { ReaderMode } from "@/features/settings/store";

/**
 * The view of the Quran text: ayah by ayah, continuous, or the pages of the mushaf. The same control at the same place
 * over each of them. Names beside the icons as far as the toolbar (an `@container`) has room.
 */
export function ModeSwitch({ value, onChange }: { value: ReaderMode; onChange: (mode: ReaderMode) => void }) {
  const { t } = useTranslation();
  const label = (Icon: typeof Rows3, text: string, short: string) => (
    <span className="inline-flex items-center gap-1.5" title={text}>
      <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
      <span className="@max-[1100px]:hidden">{text}</span>
      <span className="@min-[1100px]:hidden @max-[860px]:sr-only">{short}</span>
    </span>
  );
  return (
    <SegmentedControl<ReaderMode>
      label={t("reader.mode")}
      value={value}
      onChange={onChange}
      options={[
        { value: "ayah", label: label(Rows3, t("reader.ayahMode"), t("reader.ayahModeShort")) },
        { value: "mushaf", label: label(AlignJustify, t("reader.mushafMode"), t("reader.mushafModeShort")) },
        { value: "book", label: label(BookOpenText, t("mushaf.title"), t("mushaf.short")) },
      ]}
    />
  );
}
