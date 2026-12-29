import { useTranslation } from "react-i18next";
import { afterClose, ConfirmSheet } from "@/components/ui/Sheet";
import { answer, useRecite } from "./store";

/** Reciting aloud from the text of Warsh: it is followed on the text of Hafs, which the page then shows. */
export function AskHafs() {
  const { t } = useTranslation();
  const open = useRecite((s) => !!s.asked);
  return (
    <ConfirmSheet open={open} onOpenChange={(o) => !o && answer(false)} title={t("recite.inHafs")} confirmLabel={t("recite.inHafsGo")} onConfirm={() => answer(true, afterClose)}>
      {t("recite.inHafsText")}
    </ConfirmSheet>
  );
}
