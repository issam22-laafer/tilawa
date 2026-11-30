import { useTranslation } from "react-i18next";

/** Inline, honest message for content that isn't saved on the device yet (never a broken spinner). */
export function LoadErrorOrOffline({ onRetry, offlineKey = "offline.notSaved" }: { onRetry: () => void; offlineKey?: string }) {
  const { t } = useTranslation();
  if (!navigator.onLine) return <p className="py-6 text-muted">{t(offlineKey)}</p>;
  return (
    <p className="py-6 text-error">
      {t("common.loadError")}{" "}
      <button type="button" className="link" onClick={onRetry}>
        {t("common.retry")}
      </button>
    </p>
  );
}
