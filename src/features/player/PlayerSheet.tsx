import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ChevronsLeft,
  ChevronsRight,
  ListMusic,
  Loader,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  UserRound,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { SegmentedControl, Slider, Switch } from "@/components/ui/Controls";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useSettings } from "@/features/settings/store";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { usePlayer } from "./store";
import {
  getReciter,
  nextAyah,
  nextSurah,
  prevAyah,
  prevSurah,
  seek,
  setRepeat,
  setSleep,
  setSpeed,
  setVolume,
  toggle,
} from "./engine";
import { reciterName } from "./reciters";

function useClock() {
  const { s } = useNumber();
  return (sec: number) => {
    const m = Math.floor(sec / 60);
    const r = Math.floor(sec % 60);
    return s(`${m}:${String(r).padStart(2, "0")}`);
  };
}

export function PlayerSheet() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const clock = useClock();
  const p = usePlayer();
  const autoFollow = useSettings((s) => s.autoFollow);
  const setSettings = useSettings((s) => s.set);
  const { data: chapters } = useChapters();
  const [now, setNow] = useState(Date.now());
  const ch = p.surah ? chapters?.[p.surah - 1] : undefined;
  const reciter = getReciter(p.reciterId);
  const timed = reciter.engine !== "surah";
  const rtl = document.documentElement.dir === "rtl";

  useEffect(() => {
    if (p.sleep.mode !== "time") return;
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, [p.sleep.mode]);

  if (!p.surah) return null;
  const count = ch?.verses_count ?? 1;
  const sleepLeft = p.sleep.mode === "time" && p.sleep.until ? Math.max(0, Math.ceil((p.sleep.until - now) / 60000)) : 0;
  const numberInput =
    "h-9 w-16 rounded-[8px] border border-line bg-transparent text-center tabular-nums outline-none focus:border-accent pointer-coarse:h-11";
  const playing = p.status === "playing";
  const surahName = ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : "";
  const row = "flex flex-col gap-2 border-b border-rule py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6";
  const rowLabel = "text-[14px] text-muted";

  return (
    <Sheet open={p.expanded} onOpenChange={(o) => p.set({ expanded: o })} variant="center" title={t("player.label")}>
      {/* Now playing */}
      <div className="text-center">
        <p className="font-display text-[30px] font-bold leading-tight">{ch ? (lang === "ar" ? `سورة ${surahName}` : `Surah ${surahName}`) : ""}</p>
        {timed && p.ayah ? (
          <p className="mt-1 text-[14px] text-muted tabular-nums">
            {t("player.ayahOf", { n: n(p.ayah), total: n(count) })}
          </p>
        ) : null}
        <div className="mt-3 flex items-center justify-center gap-2">
          <span className="truncate text-[15px]">{reciterName(reciter, lang)}</span>
          <Button size="sm" variant="ghost" icon={<UserRound size={16} strokeWidth={1.6} />} onClick={() => p.set({ pickerOpen: true })}>
            {t("player.changeReciter")}
          </Button>
        </div>
      </div>

      {/* Seek */}
      <div className="mt-6">
        <Slider label={t("player.seek")} value={p.position} min={0} max={p.duration || 1} step={1} onChange={seek} dir={rtl ? "rtl" : "ltr"} />
        <div className="mt-1.5 flex justify-between text-[12px] text-muted tabular-nums">
          <span>{clock(p.position)}</span>
          <span>{clock(p.duration)}</span>
        </div>
      </div>

      {/* Transport */}
      <div className="mt-3 flex items-center justify-center gap-1 sm:gap-3">
        <IconButton label={t("player.prevSurah")} onClick={prevSurah}>
          {rtl ? <ChevronsRight {...ICON} /> : <ChevronsLeft {...ICON} />}
        </IconButton>
        <IconButton label={t("player.prevAyah")} onClick={() => void prevAyah()}>
          {rtl ? <SkipForward {...ICON} /> : <SkipBack {...ICON} />}
        </IconButton>
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t("player.pause") : t("player.play")}
          className="mx-2 inline-flex h-16 w-16 items-center justify-center rounded-full bg-accent text-on-accent transition-transform hover:bg-accent-hover active:scale-95"
        >
          {p.status === "loading" ? (
            <Loader size={26} strokeWidth={1.8} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : playing ? (
            <Pause size={26} strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={26} strokeWidth={1.8} fill="currentColor" className={rtl ? "" : "translate-x-0.5"} aria-hidden="true" />
          )}
        </button>
        <IconButton label={t("player.nextAyah")} onClick={() => void nextAyah()}>
          {rtl ? <SkipBack {...ICON} /> : <SkipForward {...ICON} />}
        </IconButton>
        <IconButton label={t("player.nextSurah")} onClick={nextSurah}>
          {rtl ? <ChevronsLeft {...ICON} /> : <ChevronsRight {...ICON} />}
        </IconButton>
      </div>

      {/* Volume */}
      <div className="mx-auto mt-4 flex max-w-[320px] items-center gap-3 text-muted">
        <button type="button" className="shrink-0 hover:text-ink" onClick={() => setVolume(p.volume > 0 ? 0 : 1)} aria-label={t("player.volume")}>
          {p.volume === 0 ? <VolumeX size={18} strokeWidth={1.6} aria-hidden="true" /> : <Volume1 size={18} strokeWidth={1.6} aria-hidden="true" />}
        </button>
        <div className="flex-1">
          <Slider label={t("player.volume")} value={p.volume} min={0} max={1} step={0.05} onChange={setVolume} dir={rtl ? "rtl" : "ltr"} />
        </div>
        <Volume2 size={18} strokeWidth={1.6} className="shrink-0" aria-hidden="true" />
      </div>

      {/* Options */}
      <div className="mt-6 border-t border-rule">
        <div className={row}>
          <span className={rowLabel}>{t("player.speed")}</span>
          <SegmentedControl
            size="sm"
            stretch
            label={t("player.speed")}
            value={p.speed}
            onChange={setSpeed}
            options={[0.75, 1, 1.25, 1.5].map((v) => ({ value: v, label: `${n(v)}×` }))}
          />
        </div>

        {timed && (
          <div className="border-b border-rule py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <span className={rowLabel}>{t("player.repeat")}</span>
              <SegmentedControl
                size="sm"
                stretch
                label={t("player.repeat")}
                value={p.repeat.mode}
                onChange={(mode) =>
                  setRepeat({
                    ...p.repeat,
                    mode,
                    from: mode === "range" ? (p.ayah ?? 1) : p.repeat.from,
                    to: mode === "range" ? Math.min(count, (p.ayah ?? 1) + 4) : p.repeat.to,
                  })
                }
                options={[
                  { value: "off", label: t("player.repeatOff") },
                  { value: "ayah", label: t("player.repeatAyah") },
                  { value: "range", label: t("player.repeatRange") },
                ]}
              />
            </div>
            {p.repeat.mode !== "off" && (
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 text-[14px] sm:justify-end">
                {p.repeat.mode === "range" && (
                  <>
                    <label className="flex items-center gap-2">
                      {t("player.from")}
                      <input
                        type="number"
                        min={1}
                        max={count}
                        value={p.repeat.from}
                        className={numberInput}
                        onChange={(e) => {
                          const from = Math.max(1, Math.min(count, Number(e.target.value) || 1));
                          setRepeat({ ...p.repeat, from, to: Math.max(from, p.repeat.to) });
                        }}
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      {t("player.to")}
                      <input
                        type="number"
                        min={p.repeat.from}
                        max={count}
                        value={p.repeat.to}
                        className={numberInput}
                        onChange={(e) => setRepeat({ ...p.repeat, to: Math.max(p.repeat.from, Math.min(count, Number(e.target.value) || 1)) })}
                      />
                    </label>
                  </>
                )}
                <label className="flex items-center gap-2">
                  {t("player.times")}
                  <input
                    type="number"
                    min={2}
                    max={50}
                    value={p.repeat.times}
                    className={numberInput}
                    onChange={(e) => setRepeat({ ...p.repeat, times: Math.max(2, Math.min(50, Number(e.target.value) || 2)) })}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        <div className="border-b border-rule py-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <span className={`${rowLabel} inline-flex items-center gap-1.5`}>
              <Moon size={15} strokeWidth={1.6} aria-hidden="true" />
              {t("player.sleep")}
            </span>
            <SegmentedControl<string>
              size="sm"
              stretch
              label={t("player.sleep")}
              value={p.sleep.mode === "time" ? String(p.sleep.minutes ?? "time") : p.sleep.mode}
              onChange={(v) => setSleep(v === "off" || v === "surah" ? v : Number(v))}
              options={[
                { value: "off", label: t("player.repeatOff") },
                { value: "15", label: t("player.minutesShort", { n: n(15) }) },
                { value: "30", label: t("player.minutesShort", { n: n(30) }) },
                { value: "60", label: t("player.minutesShort", { n: n(60) }) },
                { value: "surah", label: t("player.endOfSurah") },
              ]}
            />
          </div>
          {p.sleep.mode === "time" && <p className="mt-2 text-[13px] text-accent sm:text-end">{t("player.sleepLeft", { n: n(sleepLeft) })}</p>}
        </div>

        <div className="border-b border-rule">
          <Switch checked={p.autoContinue} onChange={(v) => p.set({ autoContinue: v })} label={t("player.continue")} />
        </div>
        <div className="border-b border-rule">
          <Switch checked={autoFollow} onChange={(v) => setSettings({ autoFollow: v })} label={t("reader.autoFollow")} />
        </div>
      </div>

      {p.queue.length > 0 && (
        <div className="mt-6">
          <h3 className="inline-flex items-center gap-1.5 text-[14px] text-muted">
            <ListMusic size={15} strokeWidth={1.6} aria-hidden="true" />
            {t("player.queue")}
          </h3>
          <ol className="mt-2 text-[15px]">
            {p.queue.map((q, i) => {
              const c = chapters?.[q.surah - 1];
              return (
                <li key={i} className="flex items-center justify-between gap-3 border-b border-rule py-2 last:border-0">
                  <span className="min-w-0 truncate">
                    <span className="me-2 text-[13px] text-muted tabular-nums">{n(i + 1)}</span>
                    {c ? (lang === "ar" ? c.name_arabic : c.name_simple) : q.surah}
                    <span className="text-[13px] text-muted"> · {reciterName(getReciter(q.reciterId), lang)}</span>
                  </span>
                  <IconButton label={t("common.remove")} className="-me-2 shrink-0" onClick={() => p.set({ queue: p.queue.filter((_, j) => j !== i) })}>
                    <X size={16} strokeWidth={1.6} />
                  </IconButton>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </Sheet>
  );
}
