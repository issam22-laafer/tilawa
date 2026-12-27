import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Download, Play, RotateCw, Square } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { IconButton } from "@/components/ui/IconButton";
import { Note, ProgressRing } from "@/components/ui/Display";
import { toast } from "@/components/ui/Toast";
import { useNumber } from "@/lib/format";
import { formatBytes, useDownloads } from "@/lib/offline";
import { useOnline } from "@/lib/useOnline";
import { usePrayerSettings } from "./prayerStore";
import { playAdhan } from "./AdhanScheduler";
import { ADHANS, NO_ADHAN, adhanFrom, adhansFor, adhanItemId, adhanName, downloadAdhan, getAdhan, isAdhanReady, type Adhan } from "./adhans";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Preview one adhan at a time; stops when the sheet closes. */
export function useAdhanPreview() {
  const [playing, setPlaying] = useState<string | null>(null);
  const stopRef = useRef<() => void>(() => {});
  useEffect(() => () => stopRef.current(), []);
  return {
    playing,
    toggle(id: string) {
      stopRef.current();
      if (playing === id) return;
      setPlaying(id);
      stopRef.current = playAdhan(id, () => setPlaying((p) => (p === id ? null : p)));
    },
    stop: () => stopRef.current(),
  };
}

function Row({ a, selected, preview, onPick }: { a: Adhan; selected: boolean; preview: ReturnType<typeof useAdhanPreview>; onPick: () => void }) {
  const { t } = useTranslation();
  const { n, s, lang, sep } = useNumber();
  const online = useOnline();
  const ready = useDownloads((st) => isAdhanReady(a, st.items));
  const active = useDownloads((st) => st.active[adhanItemId(a.id)]);
  const pct = active?.total ? Math.min(99, Math.round((active.received / active.total) * 100)) : 0;
  const from = adhanFrom(a, lang);
  const playingThis = preview.playing === a.id;
  return (
    <li className="flex items-center gap-1 border-b border-rule">
      <button type="button" onClick={onPick} className="flex min-w-0 flex-1 items-center gap-3 py-3 text-start" aria-pressed={selected}>
        <span
          className={`grid size-5 shrink-0 place-items-center rounded-full border ${selected ? "border-accent bg-accent text-on-accent" : "border-border"}`}
          aria-hidden="true"
        >
          {selected && <Check size={13} strokeWidth={2.5} />}
        </span>
        <span className="min-w-0">
          <span className={`block ${selected ? "font-semibold text-accent" : ready || online ? "text-ink" : "text-muted"}`}>{adhanName(a, lang)}</span>
          <span className="block text-[13px] text-muted">
            {from && <>{from}{sep}</>}
            {s(clock(a.seconds))}
            {a.bundled ? (
              <span className="text-accent">{sep}{t("adhan.builtIn")}</span>
            ) : ready ? (
              <span className="text-accent">{sep}{t("adhan.onDevice")}</span>
            ) : (
              <>{sep}{formatBytes(a.bytes, n)}</>
            )}
            {selected && !ready && <span className="text-warning">{sep}{t("adhan.notDownloaded")}</span>}
          </span>
        </span>
      </button>
      {active?.status === "running" ? (
        <span className="grid size-11 place-items-center">
          <ProgressRing value={pct} size={26} stroke={3} label={t("listen.downloading")} />
        </span>
      ) : active?.status === "error" ? (
        <IconButton label={t("common.retry")} onClick={onPick} disabled={!online} className="text-danger">
          <RotateCw size={18} strokeWidth={1.6} />
        </IconButton>
      ) : (
        !ready && (
          <IconButton label={`${t("offline.download")} ${adhanName(a, lang)}`} onClick={onPick} disabled={!online}>
            <Download size={18} strokeWidth={1.6} />
          </IconButton>
        )
      )}
      <IconButton
        label={playingThis ? t("adhan.stop") : `${t("adhan.preview")}: ${adhanName(a, lang)}`}
        aria-pressed={playingThis}
        onClick={() => preview.toggle(a.id)}
        disabled={!ready && !online}
        className={playingThis ? "text-accent" : ""}
      >
        {playingThis ? <Square size={16} strokeWidth={1.8} /> : <Play size={18} strokeWidth={1.6} />}
      </IconButton>
    </li>
  );
}

/**
 * Choose the adhan voice. Nothing is downloaded by default: picking a recording that isn't on the device downloads it
 * first and selects it once it's saved, so the chosen adhan always plays at prayer time, online or not.
 */
export function AdhanPicker({ open, onOpenChange, target = "main" }: { open: boolean; onOpenChange: (o: boolean) => void; target?: "main" | "fajr" }) {
  const { t } = useTranslation();
  const { lang } = useNumber();
  // Fajr: "" = the same voice as the other prayers.
  const sound = usePrayerSettings((s) => (target === "fajr" ? (s.adhan.fajrSound ?? "") : s.adhan.sound));
  const preview = useAdhanPreview();
  const select = (id: string) => {
    const p = usePrayerSettings.getState();
    p.set({ adhan: target === "fajr" ? { ...p.adhan, fajrSound: id || undefined } : { ...p.adhan, sound: id } });
  };
  const top = target === "fajr" ? { id: "", label: t("adhan.sameAsOthers") } : { id: NO_ADHAN, label: t("adhan.silent") };

  const pick = (a: Adhan) => {
    if (isAdhanReady(a)) return select(a.id);
    if (useDownloads.getState().active[adhanItemId(a.id)]?.status === "running") return;
    if (!navigator.onLine) return toast(t("offline.needsInternet"));
    void downloadAdhan(a, lang).then((ok) => {
      if (!ok) return;
      select(a.id);
      toast(t("adhan.readyToast", { name: adhanName(a, lang) }));
    });
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) preview.stop();
        onOpenChange(o);
      }}
      title={target === "fajr" ? t("adhan.fajrSound") : t("adhan.chooseSound")}
      variant="center"
    >
      <Note className="mb-2">{t("adhan.catalogHint")}</Note>
      <ul>
        <li className="border-b border-rule">
          <button type="button" onClick={() => select(top.id)} className="flex w-full items-center gap-3 py-3 text-start" aria-pressed={sound === top.id}>
            <span
              className={`grid size-5 shrink-0 place-items-center rounded-full border ${sound === top.id ? "border-accent bg-accent text-on-accent" : "border-border"}`}
              aria-hidden="true"
            >
              {sound === top.id && <Check size={13} strokeWidth={2.5} />}
            </span>
            <span className={sound === top.id ? "font-semibold text-accent" : "text-ink"}>{top.label}</span>
          </button>
        </li>
        {adhansFor(target).map((a) => (
          <Row key={a.id} a={a} selected={sound === a.id} preview={preview} onPick={() => pick(a)} />
        ))}
      </ul>
      <p className="mt-4 text-[12px] leading-relaxed text-muted">{t("adhan.catalogCredit")}</p>
    </Sheet>
  );
}

/** The chosen adhan's display name ("Notification only" for none; the bundled one if the id is unknown). */
export function useAdhanLabel(id: string) {
  const { t } = useTranslation();
  const { lang } = useNumber();
  if (id === NO_ADHAN) return t("adhan.silent");
  const a = getAdhan(id) ?? ADHANS[0];
  return adhanName(a, lang);
}
