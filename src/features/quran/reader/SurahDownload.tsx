import { useTranslation } from "react-i18next";
import { Check, Download, Loader2 } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import { readingReciter } from "@/features/player/engine";
import { audioItemId, downloadSurah, reciterDownloadable } from "@/features/player/downloads";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { cancelDownload, removeDownload, useDownloads, progressOf } from "@/lib/offline";
import { useNumber } from "@/lib/format";

/**
 * Download this surah's recitation (current reciter) for offline listening.
 * States: not downloaded → downloading n% (tap to cancel) → downloaded ✓ (tap to remove, with confirm).
 */
export function SurahDownload({ surah, surahName, labeled = false }: { surah: number; surahName: string; labeled?: boolean }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  // The recording the reader plays for this surah (the default, or a complete one when the default lacks it).
  const reciter = usePlayer((s) => readingReciter(surah, s));
  const id = audioItemId(reciter.id, surah);
  const done = useDownloads((s) => !!s.items[id]);
  const active = useDownloads((s) => s.active[id]);
  if (!reciterDownloadable(reciter)) return null;
  const cls = buttonClass("ghost", "sm", labeled ? "" : "w-10 px-0");

  if (done)
    return (
      <button
        type="button"
        className={`${cls} text-accent`}
        title={t("offline.surahReady")}
        aria-label={`${t("offline.surahReady")} — ${t("offline.removeSurah")}`}
        onClick={() => {
          // Asked in the app's own toast: the browser's dialog stops the recitation and looks foreign in the PWA.
          toast(t("offline.removeSurahConfirm", { surah: surahName }), { action: { label: t("common.remove"), run: () => void removeDownload(id).then(() => toast(t("offline.removed"))) } });
        }}
      >
        <Check size={18} strokeWidth={1.8} aria-hidden="true" />
        {labeled && t("offline.downloaded")}
      </button>
    );
  if (active?.status === "running") {
    const share = progressOf(active);
    const pct = share === null ? null : Math.round(share * 100);
    return (
      <button type="button" className={`${cls} text-accent tabular-nums`} onClick={() => cancelDownload(id)} aria-label={t("common.cancel")} title={t("common.cancel")}>
        <Loader2 size={16} strokeWidth={1.8} className="motion-safe:animate-spin" aria-hidden="true" />
        {pct != null ? t("khatma.percent", { n: n(pct) }) : "…"}
      </button>
    );
  }
  const label = t("offline.downloadSurah", { reciter: reciterName(reciter, lang) });
  const start = async () => {
    toast(t("offline.downloadStarted"));
    const ok = await downloadSurah(reciter, surah, `${reciterName(reciter, lang)} — ${surahName}`);
    if (ok) toast(t("listen.downloaded"));
    else if (useDownloads.getState().active[id]?.status === "error")
      toast(t(useDownloads.getState().active[id]?.error === "space" ? "offline.noSpace" : "listen.downloadFailed"), { action: { label: t("common.retry"), run: () => void start() } });
  };
  if (!labeled)
    return (
      <IconButton label={label} disabled={!navigator.onLine} onClick={() => void start()}>
        <Download {...ICON} />
      </IconButton>
    );
  return (
    <button type="button" className={cls} disabled={!navigator.onLine} onClick={() => void start()} title={label}>
      <Download size={18} strokeWidth={1.6} aria-hidden="true" />
      {t("offline.download")}
    </button>
  );
}
