import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/Toast";
import { haptic } from "@/lib/haptics";
import { useLibrary } from "./store";

/**
 * The reader's flag: one place in the Quran, put by hand, that "continue reading" goes back to. Every view of the
 * text puts, moves and removes it through here.
 */
export function useReadingFlag() {
  const { t } = useTranslation();
  const flag = useLibrary((s) => s.readingMark);
  /** `at`: the place, by its Hafs number, or null to take the flag away. `place`: how the reader calls it. */
  const put = (at: { surah: number; ayah: number } | null, place = "") => {
    const before = useLibrary.getState().readingMark;
    useLibrary.getState().setReadingMark(at);
    haptic("light");
    toast(at ? t(before ? "flag.moved" : "flag.put", { place }) : t("flag.removed"), {
      action: { label: t("common.undo"), run: () => useLibrary.setState({ readingMark: before }) },
    });
  };
  return { flag, put };
}
