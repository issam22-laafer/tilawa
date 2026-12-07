import { useTranslation } from "react-i18next";
import { ErrorState } from "./Page";

/** The one load-error state: an honest offline note, or the error with a Retry button (never a broken spinner). */
export function LoadErrorOrOffline({ onRetry, offlineKey = "offline.notSaved", message }: { onRetry: () => void; offlineKey?: string; message?: string }) {
  const { t } = useTranslation();
  return <div className="py-4"><ErrorState onRetry={onRetry} message={message ?? t("common.loadError")} offlineText={t(offlineKey)} /></div>;
}
