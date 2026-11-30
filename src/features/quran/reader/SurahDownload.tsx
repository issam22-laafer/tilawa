import { useTranslation } from "react-i18next";
import { Check, Download } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import { getReciter } from "@/features/player/engine";
import { audioItemId, downloadSurah, reciterDownloadable } from "@/features/player/downloads";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { cancelDownload, useDownloads } from "@/lib/offline";
import { useNumber } from "@/lib/format";

/** Reading-bar control: download this surah's recitation (current reciter) for offline listening. */
export function SurahDownload({ surah, surahName }: { surah: number; surahName: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const reciterId = usePlayer((s) => s.reciterId);
  const reciter = getReciter(reciterId);
  const id = audioItemId(reciterId, surah);
  const done = useDownloads((s) => !!s.items[id]);
  const active = useDownloads((s) => s.active[id]);
  if (!reciterDownloadable(reciter)) return null;

  if (done)
    return (
      <span className="inline-flex h-10 w-10 items-center justify-center text-accent" title={t("offline.surahReady")} aria-label={t("offline.surahReady")}>
        <Check {...ICON} />
      </span>
    );
  if (active?.status === "running") {
    const pct = active.total ? Math.round((active.received / active.total) * 100) : null;
    return (
      <button type="button" className="h-10 min-w-10 px-1 text-[12px] text-accent tabular-nums" onClick={() => cancelDownload(id)} aria-label={t("common.cancel")} title={t("common.cancel")}>
        {pct != null ? t("khatma.percent", { n: n(pct) }) : "…"}
      </button>
    );
  }
  return (
    <IconButton
      label={t("offline.downloadSurah", { reciter: reciterName(reciter, lang) })}
      disabled={!navigator.onLine}
      onClick={async () => {
        const ok = await downloadSurah(reciter, surah, `${reciterName(reciter, lang)} — ${surahName}`);
        if (!ok && useDownloads.getState().active[id]?.status === "error") toast(t("listen.downloadFailed"));
      }}
    >
      <Download {...ICON} />
    </IconButton>
  );
}
