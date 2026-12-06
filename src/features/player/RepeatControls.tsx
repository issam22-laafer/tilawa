import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@/components/ui/Controls";
import { useNumber } from "@/lib/format";
import { setRepeat } from "./engine";
import { usePlayer } from "./store";

const numberInput =
  "h-9 w-16 rounded-[8px] border border-line bg-transparent text-center tabular-nums outline-none focus:border-accent pointer-coarse:h-11";
const rowLabel = "text-[14px] text-muted";
const row = "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6";

/** Repeat off / ayah / range with from–to, times and a pause between repeats. Player sheet + memorization panel. */
export function RepeatControls({ count }: { count: number }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const p = usePlayer();
  return (
    <div className="border-b border-rule py-4">
      <div className={row}>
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
              from: mode === "range" ? (p.ayah ?? p.repeat.from ?? 1) : p.repeat.from,
              to: mode === "range" ? Math.min(count, (p.ayah ?? p.repeat.from ?? 1) + 4) : p.repeat.to,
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
        <>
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
