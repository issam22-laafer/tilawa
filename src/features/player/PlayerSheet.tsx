import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowDown, ArrowUp, RotateCcw, RotateCw } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { useVerse } from "@/lib/api/quran";
import { useTranslation } from "react-i18next";
import {
  ChevronsLeft,
  ChevronsRight,
  ListMusic,
  Loader,
  Moon,
  Pause,
  Play,
  UserRound,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { afterClose, Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { SegmentedControl, Slider, Switch } from "@/components/ui/Controls";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { followsAyah } from "./follow";
import { useWarsh, WARSH_FONT } from "@/lib/warsh";
import { useSettings } from "@/features/settings/store";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { usePlayer } from "./store";
import { isBookPath } from "@/components/layout/nav";
import { useGoToAyah } from "@/features/quran/reader/place";
import {
  getReciter,
  nextSurah,
  prevSurah,
  seek,
  setSleep,
  setSpeed,
  setVolume,
  toggle,
  playingReciterId,
} from "./engine";
import { reciterName } from "./reciters";
import { RepeatControls } from "./RepeatControls";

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
  // The position moves four times a second: closed, the sheet doesn't follow it.
  const seen = useRef<ReturnType<typeof usePlayer.getState>>(undefined);
  const p = usePlayer((s) => {
    const last = seen.current;
    if (!last || s.expanded || last.expanded || s.surah !== last.surah) seen.current = s;
    return seen.current!;
  });
  const autoFollow = useSettings((s) => s.autoFollow);
  const { pathname } = useLocation();
  const goToAyah = useGoToAyah();
  const memoOn = useSettings((s) => s.hideText);
  const setSettings = useSettings((s) => s.set);
  const { data: chapters } = useChapters();
  const [now, setNow] = useState(Date.now());
  const ch = p.surah ? chapters?.[p.surah - 1] : undefined;
  const reciter = getReciter(playingReciterId(p));
  const timed = followsAyah(reciter) && !!p.ayah;
  const rtl = document.documentElement.dir === "rtl";
  // A recording of Warsh shows its own text and numbers.
  const warsh = useWarsh(p.expanded && p.warshAyah != null).data?.surahs[(p.surah ?? 1) - 1];
  const warshVerse = p.warshAyah ? warsh?.[p.warshAyah - 1] : undefined;
  const verse = useVerse(p.expanded && timed && !p.warshAyah && p.surah && p.ayah ? `${p.surah}:${p.ayah}` : null);

  useEffect(() => {
    if (p.sleep.mode !== "time") return;
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, [p.sleep.mode]);

  if (!p.surah) return null;
  const count = (p.warshAyah ? warsh?.length : undefined) ?? ch?.verses_count ?? 1;
  const sleepLeft = p.sleep.mode === "time" && p.sleep.until ? Math.max(0, Math.ceil((p.sleep.until - now) / 60000)) : 0;
  const playing = p.status === "playing";
  const surahName = ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : "";
  const row = "flex flex-col gap-2 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6";
  const rowLabel = "text-[14px] text-text-2";
  const move = (i: number, d: number) => {
    const q = [...p.queue];
    const j = i + d;
    if (j < 0 || j >= q.length) return;
    [q[i], q[j]] = [q[j], q[i]];
    p.set({ queue: q });
  };

  return (
    <Sheet open={p.expanded} onOpenChange={(o) => p.set({ expanded: o })} variant="center" title={t("player.label")}>
      {/* Now playing */}
      <div className="text-center">
        <p className="text-[13px] text-text-3">{t("player.playingFrom")}</p>
        <p className="font-surah text-[48px] leading-[1.5] text-text" lang="ar" dir="rtl">
          {ch?.name_arabic ?? ""}
        </p>
        {lang !== "ar" && <p className="text-[15px] text-text-2">{surahName}</p>}
        <p className="mt-1 truncate text-[15px] text-text">{reciterName(reciter, lang)}</p>
        {timed && p.ayah ? (
          <div className="mx-auto mt-4 max-w-[560px] rounded-[var(--r-md)] bg-surface-2 p-4">
            <p className="text-[13px] tabular-nums text-text-3">{t("player.ayahOf", { n: n(p.warshAyah ?? p.ayah), total: n(count) })}</p>
            {(warshVerse || verse.data) && (
              <p className="quran-text mt-1 line-clamp-4 text-[22px] leading-[2] text-text" style={warshVerse && { fontFamily: WARSH_FONT }} lang="ar" dir="rtl">
                {warshVerse?.text ?? verse.data?.text_uthmani}
              </p>
            )}
            <Link
              to={`/surah/${p.surah}/${warshVerse?.at ?? p.ayah}`}
              onClick={(e) => {
                p.set({ expanded: false });
                // Reading in the mushaf: its page, there.
                if (!isBookPath(pathname)) return;
                e.preventDefault();
                afterClose(() => void goToAyah(p.surah!, warshVerse?.at ?? p.ayah!));
              }}
              className={buttonClass("ghost", "sm", "mt-1")}
            >
              {t("player.openInReader")}
            </Link>
          </div>
        ) : null}
      </div>

      {/* Seek */}
      <div className="mt-6">
        <Slider label={t("player.seek")} value={p.position} min={0} max={p.duration || 1} step={1} onChange={seek} dir={rtl ? "rtl" : "ltr"} />
        <div className="mt-1 flex justify-between text-[13px] tabular-nums text-text-2">
          <span>{clock(p.position)}</span>
          <span dir="ltr">−{clock(Math.max(0, p.duration - p.position))}</span>
        </div>
      </div>

      {/* Transport */}
      <div className="mt-3 flex items-center justify-center gap-1 sm:gap-3">
        <IconButton label={t("player.prevSurah")} onClick={prevSurah}>
          {rtl ? <ChevronsRight {...ICON} /> : <ChevronsLeft {...ICON} />}
        </IconButton>
        <IconButton label={t("player.back10")} onClick={() => seek(Math.max(0, p.position - 10))}>
          <RotateCcw {...ICON} />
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
        <IconButton label={t("player.fwd10")} onClick={() => seek(Math.min(p.duration || 0, p.position + 10))}>
          <RotateCw {...ICON} />
        </IconButton>
        <IconButton label={t("player.nextSurah")} onClick={nextSurah}>
          {rtl ? <ChevronsLeft {...ICON} /> : <ChevronsRight {...ICON} />}
        </IconButton>
      </div>

      {/* Volume */}
      <div className="mx-auto mt-4 flex max-w-[320px] items-center gap-3 text-text-2">
        <button type="button" className="-m-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:text-ink" onClick={() => setVolume(p.volume > 0 ? 0 : 1)} aria-label={t("player.volume")}>
          {p.volume === 0 ? <VolumeX size={18} strokeWidth={1.6} aria-hidden="true" /> : <Volume1 size={18} strokeWidth={1.6} aria-hidden="true" />}
        </button>
        <div className="flex-1">
          <Slider label={t("player.volume")} value={p.volume} min={0} max={1} step={0.05} onChange={setVolume} dir={rtl ? "rtl" : "ltr"} />
        </div>
        <Volume2 size={18} strokeWidth={1.6} className="shrink-0" aria-hidden="true" />
      </div>

      {/* Options */}
      <div className="mt-4 flex justify-center">
        <Button size="sm" variant="secondary" icon={<UserRound size={16} strokeWidth={1.5} />} onClick={() => p.set({ pickerOpen: true })}>
          {t("player.changeReciter")}
        </Button>
      </div>

      <div className="mt-6 border-t border-border">
        <div className={row}>
          <span className={rowLabel}>{t("player.speed")}</span>
          <SegmentedControl
            size="sm"
            stretch
            label={t("player.speed")}
            value={p.speed}
            onChange={setSpeed}
            options={[0.75, 1, 1.25, 1.5, 2].map((v) => ({ value: v, label: `${n(v)}×` }))}
          />
        </div>

        {timed && p.surah && <RepeatControls surah={p.surah} count={count} />}

        <div className="border-b border-border py-4">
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
                { value: "45", label: t("player.minutesShort", { n: n(45) }) },
                { value: "60", label: t("player.minutesShort", { n: n(60) }) },
                { value: "surah", label: t("player.endOfSurah") },
              ]}
            />
          </div>
          {p.sleep.mode === "time" && <p className="mt-2 text-[13px] text-accent sm:text-end">{t("player.sleepLeft", { n: n(sleepLeft) })}</p>}
        </div>

        <div className="border-b border-border">
          <Switch checked={p.autoContinue} onChange={(v) => p.set({ autoContinue: v })} label={t("player.continue")} />
        </div>
        <div className="border-b border-border">
          <Switch checked={autoFollow} onChange={(v) => setSettings({ autoFollow: v })} label={t("reader.autoFollow")} />
        </div>
        <div className="border-b border-border">
          <Switch checked={memoOn} onChange={(v) => setSettings({ hideText: v })} label={t("memo.on")} hint={t("memo.hideWhileRecitingHint")} />
        </div>
      </div>

      {p.queue.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-1.5 text-[14px] font-medium text-text-2">
              <ListMusic size={16} strokeWidth={1.5} aria-hidden="true" />
              {t("player.queue")}
            </h3>
            <Button size="sm" variant="ghost" onClick={() => p.set({ queue: [] })}>
              {t("player.clearQueue")}
            </Button>
          </div>
          <ol className="mt-2 text-[15px]">
            {p.queue.map((q, i) => {
              const c = chapters?.[q.surah - 1];
              return (
                <li key={i} className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0">
                  <span className="min-w-0 truncate">
                    <span className="me-2 text-[13px] text-text-2 tabular-nums">{n(i + 1)}</span>
                    {c ? (lang === "ar" ? c.name_arabic : c.name_simple) : q.surah}
                    <span className="text-[13px] text-text-2"> · {reciterName(getReciter(q.reciterId), lang)}</span>
                  </span>
                  <span className="-me-2 flex shrink-0">
                    <IconButton label={t("player.moveUp")} disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp size={18} strokeWidth={1.5} />
                    </IconButton>
                    <IconButton label={t("player.moveDown")} disabled={i === p.queue.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown size={18} strokeWidth={1.5} />
                    </IconButton>
                    <IconButton label={t("common.remove")} onClick={() => p.set({ queue: p.queue.filter((_, j) => j !== i) })}>
                      <X size={18} strokeWidth={1.5} />
                    </IconButton>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </Sheet>
  );
}
