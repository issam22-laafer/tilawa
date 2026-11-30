import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronsLeft, ChevronsRight, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Field, Slider, Switch, TextToggle } from "@/components/ui/Controls";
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
  const numberInput = "w-16 border-b border-ink bg-transparent py-1 text-center outline-none focus:border-accent";

  return (
    <Sheet
      open={p.expanded}
      onOpenChange={(o) => p.set({ expanded: o })}
      variant="bottom"
      title={
        <>
          {ch ? (lang === "ar" ? `سورة ${ch.name_arabic}` : `Surah ${ch.name_simple}`) : ""}
          {p.ayah ? <span className="text-accent"> · {n(p.ayah)}</span> : null}
        </>
      }
    >
      <p className="text-[14px] text-muted">
        {reciterName(reciter, lang)} ·{" "}
        <button type="button" className="link" onClick={() => p.set({ pickerOpen: true })}>
          {t("player.changeReciter")}
        </button>
      </p>

      <div className="mt-6">
        <Slider
          label={t("player.seek")}
          value={p.position}
          min={0}
          max={p.duration || 1}
          step={1}
          onChange={seek}
          dir={rtl ? "rtl" : "ltr"}
        />
        <div className="mt-1 flex justify-between text-[13px] text-muted tabular-nums">
          <span>{clock(p.position)}</span>
          <span>{clock(p.duration)}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        <IconButton label={t("player.prevSurah")} onClick={prevSurah}>
          {rtl ? <ChevronsRight {...ICON} /> : <ChevronsLeft {...ICON} />}
        </IconButton>
        <IconButton label={t("player.prevAyah")} onClick={() => void prevAyah()}>
          {rtl ? <SkipForward {...ICON} /> : <SkipBack {...ICON} />}
        </IconButton>
        <IconButton label={p.status === "playing" ? t("player.pause") : t("player.play")} onClick={toggle} className="h-14 w-14 text-ink">
          {p.status === "playing" ? <Pause size={28} strokeWidth={1.6} /> : <Play size={28} strokeWidth={1.6} />}
        </IconButton>
        <IconButton label={t("player.nextAyah")} onClick={() => void nextAyah()}>
          {rtl ? <SkipBack {...ICON} /> : <SkipForward {...ICON} />}
        </IconButton>
        <IconButton label={t("player.nextSurah")} onClick={nextSurah}>
          {rtl ? <ChevronsLeft {...ICON} /> : <ChevronsRight {...ICON} />}
        </IconButton>
      </div>

      <Field label={t("player.speed")}>
        <TextToggle
          label={t("player.speed")}
          value={p.speed}
          onChange={setSpeed}
          options={[0.75, 1, 1.25, 1.5].map((v) => ({ value: v, label: `${n(v)}×` }))}
        />
      </Field>

      {timed && (
        <Field label={t("player.repeat")}>
          <TextToggle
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
          {p.repeat.mode !== "off" && (
            <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-3 text-[15px]">
              {p.repeat.mode === "range" && (
                <>
                  <label className="flex items-baseline gap-2">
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
                  <label className="flex items-baseline gap-2">
                    {t("player.to")}
                    <input
                      type="number"
                      min={p.repeat.from}
                      max={count}
                      value={p.repeat.to}
                      className={numberInput}
                      onChange={(e) =>
                        setRepeat({ ...p.repeat, to: Math.max(p.repeat.from, Math.min(count, Number(e.target.value) || 1)) })
                      }
                    />
                  </label>
                </>
              )}
              <label className="flex items-baseline gap-2">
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
        </Field>
      )}

      <Field label={t("player.sleep")}>
        <TextToggle<string>
          label={t("player.sleep")}
          value={p.sleep.mode === "time" ? "time" : p.sleep.mode}
          onChange={(v) => setSleep(v === "off" || v === "surah" ? v : Number(v))}
          options={[
            { value: "off", label: t("player.repeatOff") },
            { value: "15", label: t("player.minutesShort", { n: n(15) }) },
            { value: "30", label: t("player.minutesShort", { n: n(30) }) },
            { value: "60", label: t("player.minutesShort", { n: n(60) }) },
            { value: "surah", label: t("player.endOfSurah") },
          ]}
        />
        {p.sleep.mode === "time" && (
          <p className="mt-2 text-[13px] text-accent">{t("player.sleepLeft", { n: n(sleepLeft) })}</p>
        )}
      </Field>

      <Field label={t("player.volume")}>
        <Slider label={t("player.volume")} value={p.volume} min={0} max={1} step={0.05} onChange={setVolume} dir={rtl ? "rtl" : "ltr"} />
      </Field>

      <div className="border-b border-rule">
        <Switch checked={p.autoContinue} onChange={(v) => p.set({ autoContinue: v })} label={t("player.continue")} />
      </div>
      <div className="border-b border-rule">
        <Switch checked={autoFollow} onChange={(v) => setSettings({ autoFollow: v })} label={t("reader.autoFollow")} />
      </div>

      {p.queue.length > 0 && (
        <Field label={t("player.queue")}>
          <ul className="text-[15px]">
            {p.queue.map((q, i) => {
              const c = chapters?.[q.surah - 1];
              return (
                <li key={i} className="flex items-baseline justify-between border-b border-rule py-2 last:border-0">
                  <span>
                    {c ? (lang === "ar" ? c.name_arabic : c.name_simple) : q.surah}
                    <span className="text-[13px] text-muted"> · {reciterName(getReciter(q.reciterId), lang)}</span>
                  </span>
                  <button
                    type="button"
                    className="link text-[13px]"
                    onClick={() => p.set({ queue: p.queue.filter((_, j) => j !== i) })}
                  >
                    {t("common.remove")}
                  </button>
                </li>
              );
            })}
          </ul>
        </Field>
      )}
    </Sheet>
  );
}
