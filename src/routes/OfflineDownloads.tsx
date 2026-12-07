import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import { useQuery } from "@tanstack/react-query";
import { Check, Download } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { getJson } from "@/lib/api/http";
import { useNumber } from "@/lib/format";
import {
  cancelDownload,
  downloadAudio,
  downloadText,
  formatBytes,
  removeAllDownloads,
  removeDownload,
  storageEstimate,
  useDownloads,
} from "@/lib/offline";
import { getReciter } from "@/features/player/engine";
import { downloadAll, fullMushafSize, reciterDownloadable } from "@/features/player/downloads";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { useChapters } from "@/lib/api/quran";
import { BackLink, PageHeader, SectionHeader } from "@/components/ui/Page";
import { Button } from "@/components/ui/Button";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);
  return online;
}

/** One row: name · size/status · download / cancel / retry / delete. */
export function DownloadRow({ id, title, sub, onDownload }: { id: string; title: ReactNode; sub?: ReactNode; onDownload: () => void }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const online = useOnline();
  const item = useDownloads((s) => s.items[id]);
  const active = useDownloads((s) => s.active[id]);
  const pct = active?.total ? Math.min(99, Math.round((active.received / active.total) * 100)) : null;

  return (
    <li className="list-row flex-wrap items-center justify-between gap-y-2 py-3">
      <span className="min-w-0">
        <span className="inline-flex items-center gap-2">
          {title}
          {item && <Check size={15} strokeWidth={1.6} className="text-accent" aria-label={t("offline.ready")} />}
        </span>
        {sub && <span className="block text-[13px] text-muted">{sub}</span>}
      </span>
      <span className="flex items-center gap-2 text-[14px]">
        {item && !active && (
          <>
            <span className="text-muted">{formatBytes(item.size, n)}</span>
            <Button variant="ghost" size="sm" className="text-muted" onClick={() => void removeDownload(id)}>
              {t("common.delete")}
            </Button>
          </>
        )}
        {active?.status === "running" && (
          <>
            <span className="text-accent tabular-nums" aria-live="polite">
              {pct != null ? t("khatma.percent", { n: n(pct) }) : active.received ? formatBytes(active.received, n) : t("offline.starting")}
            </span>
            <Button variant="ghost" size="sm" className="text-muted" onClick={() => cancelDownload(id)}>
              {t("common.cancel")}
            </Button>
          </>
        )}
        {active?.status === "error" && (
          <>
            <span className="text-error">{t("offline.failed")}</span>
            <Button size="sm" disabled={!online} onClick={active.retry}>
              {t("common.retry")}
            </Button>
          </>
        )}
        {!item && !active && (
          <IconButton label={online ? t("listen.download") : t("offline.needsInternet")} disabled={!online} onClick={onDownload} className="text-accent">
            <Download size={18} strokeWidth={1.75} />
          </IconButton>
        )}
      </span>
    </li>
  );
}

const TEXT_PACKS = [
  { edition: "ar.muyassar", key: "offline.muyassar" },
  { edition: "en.sahih", label: "Saheeh International (English)" },
  { edition: "fr.hamidullah", label: "Muhammad Hamidullah (Français)" },
];

function MoreTranslations() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const q = useQuery({
    queryKey: ["aq-editions"],
    enabled: open,
    queryFn: () =>
      getJson<{ data: { identifier: string; language: string; englishName: string; name: string }[] }>(
        "https://api.alquran.cloud/v1/edition?format=text&type=translation",
      ).then((d) => d.data),
    staleTime: 7 * 24 * 60 * 60 * 1000,
  });
  const list = (q.data ?? []).filter((e) => !TEXT_PACKS.some((p) => p.edition === e.identifier)).filter((e) => !filter || `${e.englishName} ${e.language} ${e.name}`.toLowerCase().includes(filter.toLowerCase()));
  return (
    <>
      <Button variant="ghost" size="sm" className="mt-3 -ms-3" disabled={!navigator.onLine} onClick={() => setOpen(true)}>
        {t("offline.moreTranslations")}
      </Button>
      <Sheet open={open} onOpenChange={setOpen} title={t("offline.moreTranslations")}>
        <SearchField data-autofocus label={t("reader.findTranslation")} value={filter} onValueChange={setFilter} />
        {q.isPending && <div className="skeleton mt-4 h-24" />}
        {q.isError && <LoadErrorOrOffline onRetry={() => q.refetch()} />}
        <ul className="mt-2">
          {list.map((e) => (
            <DownloadRow key={e.identifier} id={`text:${e.identifier}`} title={e.englishName} sub={e.language} onDownload={() => downloadText(e.identifier, `${e.englishName} (${e.language})`)} />
          ))}
        </ul>
      </Sheet>
    </>
  );
}

export default function OfflineDownloads() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const online = useOnline();
  const items = useDownloads((s) => s.items);
  const reciterId = usePlayer((s) => s.reciterId);
  const reciter = getReciter(reciterId);
  const { data: chapters } = useChapters();
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [confirmAll, setConfirmAll] = useState<{ size: number | null } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const stopAll = useRef(false);
  const active = useDownloads((s) => s.active);

  useEffect(() => {
    void storageEstimate().then(setEst);
    void navigator.storage?.persisted?.().then(setPersisted);
  }, [items]);

  const audioItems = Object.values(items).filter((i) => i.kind === "audio" && i.id.startsWith("audio:"));
  const surahTitle = (s: number) => {
    const c = chapters?.[s - 1];
    return `${reciterName(reciter, lang)} — ${c ? (lang === "ar" ? `سورة ${c.name_arabic}` : c.name_simple) : s}`;
  };
  const downloadable = reciterDownloadable(reciter);

  return (
    <section className="page max-w-[760px]">
      <title>{`${t("offline.title")} | ${t("site.name")}`}</title>
      <BackLink to="/settings" label={t("nav.settings")} />
      <PageHeader title={<>{t("offline.title")}</>} subtitle={t("offline.intro")} />

      <SectionHeader className="mt-12" title={t("offline.storage")} />
      <p className="py-3 text-[15px]">
        {est ? t("offline.usage", { used: formatBytes(est.usage, n), quota: formatBytes(est.quota, n) }) : "—"}
        {persisted != null && <span className="block text-[13px] text-muted">{persisted ? t("offline.persisted") : t("offline.notPersisted")}</span>}
      </p>
      <Button variant="danger" size="sm" onClick={() => setConfirmClear(true)} disabled={!Object.keys(items).length}>
        {t("offline.clearDownloads")}
      </Button>

      <SectionHeader className="mt-12" title={t("offline.texts")} />
      <ul>
        {TEXT_PACKS.map((p) => (
          <DownloadRow key={p.edition} id={`text:${p.edition}`} title={p.key ? t(p.key) : p.label} onDownload={() => downloadText(p.edition, p.key ? t(p.key) : p.label!)} />
        ))}
        {Object.values(items)
          .filter((i) => i.kind === "text" && !TEXT_PACKS.some((p) => `text:${p.edition}` === i.id))
          .map((i) => (
            <DownloadRow key={i.id} id={i.id} title={i.title} onDownload={() => {}} />
          ))}
      </ul>
      <MoreTranslations />
      <p className="mt-3 text-[13px] text-muted">{t("offline.textsHint")}</p>

      <SectionHeader className="mt-12" title={t("offline.audio")} />
      <div className="py-3 text-[15px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{reciterName(reciter, lang)}</span>
          <Button variant="ghost" size="sm" onClick={() => usePlayer.getState().set({ pickerOpen: true })}>
            {t("player.changeReciter")}
          </Button>
        </div>
        {downloadable ? (
          <Button className="mt-3" disabled={!online} onClick={async () => setConfirmAll({ size: await fullMushafSize(reciter).catch(() => null) })}>
            {t("offline.downloadMushaf")}
          </Button>
        ) : (
          <p className="mt-2 text-[14px] text-muted">{t("offline.notDownloadable")}</p>
        )}
        <p className="mt-2 text-[13px] text-muted">{t("offline.perSurahHint")}</p>
      </div>
      <ul>
        {Object.entries(active)
          .filter(([id]) => id.startsWith("audio:") && !items[id])
          .map(([id, a]) => (
            <DownloadRow key={id} id={id} title={a.title} onDownload={a.retry} />
          ))}
        {audioItems.map((i) => (
          <DownloadRow key={i.id} id={i.id} title={i.title} onDownload={() => {}} />
        ))}
      </ul>

      <SectionHeader className="mt-12" title={t("offline.adhan")} />
      <ul>
        <DownloadRow
          id="adhan:adhan-2"
          title={t("adhan.sound2")}
          sub={t("offline.adhanHint")}
          onDownload={() => void downloadAudio("adhan:adhan-2", t("adhan.sound2"), [`${location.origin}/audio/adhan-2.mp3`])}
        />
      </ul>

      <ConfirmSheet
        open={!!confirmAll}
        onOpenChange={(o) => !o && setConfirmAll(null)}
        title={t("offline.downloadMushaf")}
        confirmLabel={t("listen.download")}
        onConfirm={() => {
          setConfirmAll(null);
          stopAll.current = false;
          void downloadAll(reciter, surahTitle, () => stopAll.current || !navigator.onLine);
        }}
      >
        {t("offline.mushafWarning", { reciter: reciterName(reciter, lang), size: confirmAll?.size ? formatBytes(confirmAll.size, n) : t("offline.sizeUnknown") })}
      </ConfirmSheet>

      <ConfirmSheet
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t("offline.clearDownloads")}
        confirmLabel={t("settings.clearYes")}
        danger
        onConfirm={async () => {
          stopAll.current = true;
          await removeAllDownloads();
          setConfirmClear(false);
        }}
      >
        {t("offline.clearConfirm")}
      </ConfirmSheet>
    </section>
  );
}
