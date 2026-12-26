import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/Toast";
import { useSettings } from "@/features/settings/store";
import { isWarsh } from "./choose";
import { setReciter } from "./engine";
import type { Reciter } from "./reciters";

/** "Use for reading": makes a recording the reader's, then offers to go there (for one of Warsh, in its own text). */
export function useReadWith() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (r: Reciter, name: string) => {
    setReciter(r.id, r);
    const { riwaya, set } = useSettings.getState();
    const other = isWarsh(r) ? (riwaya === "warsh" ? null : "warsh") : riwaya === "warsh" ? "hafs" : null;
    toast(t(other === "warsh" ? "listen.chosenForWarsh" : other ? "listen.chosenForHafs" : "listen.chosenForReading", { name }), {
      duration: other ? 8000 : undefined,
      action: {
        label: t(other === "warsh" ? "listen.readWarsh" : other ? "listen.readHafs" : "listen.openReader"),
        run: () => {
          if (other) set({ riwaya: other });
          navigate("/continue");
        },
      },
    });
  };
}
