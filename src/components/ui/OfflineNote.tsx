import { useTranslation } from "react-i18next";
import { Button } from "./Button";

/** The one load-error state: an honest offline note, or the error with a Retry button (never a broken spinner). */
export function LoadErrorOrOffline({ onRetry, offlineKey = "offline.notSaved", message }: { onRetry: () => void; offlineKey?: string; message?: string }) {
  const { t } = useTranslation();
  if (!navigator.onLine) return <p className="py-6 text-muted">{t(offlineKey)}</p>;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-6" role="alert">
      <p className="text-error">{message ?? t("common.loadError")}</p>
      <Button size="sm" onClick={onRetry}>
        {t("common.retry")}
      </Button>
    </div>
  );
}
