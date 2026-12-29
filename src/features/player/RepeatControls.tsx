import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@/components/ui/Controls";
import { NumberField } from "@/components/ui/NumberField";
import { useNumber } from "@/lib/format";
import { setRepeat } from "./engine";
import { usePlayer } from "./store";

const rowLabel = "text-[14px] text-muted";
const row = "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6";

/** Repeat off / ayah / range with from–to, times and a pause between repeats. Player sheet + memorization panel. */
export function RepeatControls({ surah, count, onScreen }: { surah: number; count: number; /** The ayah being read, to begin a range at when nothing plays. */ onScreen?: number }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const p = usePlayer();
  const ayah = (p.surah === surah ? (p.warshAyah ?? p.ayah) : null) ?? onScreen ?? (p.repeat.surah === surah ? p.repeat.from : 1);
  // A range chosen in another surah is not one of this.
  const shown = p.repeat.mode === "range" && p.repeat.surah && p.repeat.surah !== surah ? "off" : p.repeat.mode;
  return (
    <div className="border-b border-rule py-4">
      <div className={row}>
        <span className={rowLabel}>{t("player.repeat")}</span>
        <SegmentedControl
          size="sm"
          stretch
          label={t("player.repeat")}
          value={shown}
          onChange={(mode) =>
            setRepeat({
              ...p.repeat,
              surah,
              mode,
              from: mode === "range" ? ayah : p.repeat.from,
              to: mode === "range" ? Math.min(count, ayah + 4) : p.repeat.to,
            })
          }
          options={[
            { value: "off", label: t("player.repeatOff") },
            { value: "ayah", label: t("player.repeatAyah") },
            { value: "range", label: t("player.repeatRange") },
          ]}
        />
      </div>
      {shown !== "off" && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 text-[14px] sm:justify-end">
            {shown === "range" && (
              <>
                <label className="flex items-center gap-2">
                  {t("player.from")}
                  <NumberField min={1} max={count} value={p.repeat.from} onChange={(from) => setRepeat({ ...p.repeat, surah, from, to: Math.max(from, p.repeat.to) })} />
                </label>
                <label className="flex items-center gap-2">
                  {t("player.to")}
                  <NumberField min={p.repeat.from} max={count} value={p.repeat.to} onChange={(to) => setRepeat({ ...p.repeat, surah, to })} />
                </label>
              </>
            )}
            <label className="flex items-center gap-2">
              {t("player.times")}
              <NumberField min={2} max={50} value={p.repeat.times} onChange={(times) => setRepeat({ ...p.repeat, times })} />
            </label>
          </div>
          <div className={`mt-3 ${row}`}>
            <span className={rowLabel}>{t("player.gap")}</span>
            <SegmentedControl
              size="sm"
              stretch
              label={t("player.gap")}
              value={p.repeat.gap ?? 0}
              onChange={(gap) => setRepeat({ ...p.repeat, gap })}
              options={[0, 2, 5, 10].map((v) => ({ value: v, label: v ? t("player.seconds", { n: n(v) }) : t("player.noGap") }))}
            />
          </div>
        </>
      )}
    </div>
  );
}
