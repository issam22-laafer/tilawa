import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EyeOff, Mic, Play, X } from "lucide-react";
import { afterClose, Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { SegmentedControl, Switch } from "@/components/ui/Controls";
import { Fwd } from "@/components/ui/Fwd";
import { useSettings } from "@/features/settings/store";
import { playSurah, readingReciter } from "@/features/player/engine";
import { followsAyah } from "@/features/player/follow";
import type { WarshAyah } from "@/lib/warsh";
import { usePlayer } from "@/features/player/store";
import { RepeatControls } from "@/features/player/RepeatControls";
import { useReaderUi } from "./readerUi";
import { useMemoReveal, type MemoStyle } from "./memo";
import { open as recite } from "@/features/recite/store";
import { SoundsSwitch } from "@/features/recite/SoundsSwitch";

/**
 * وضع الحفظ والمراجعة: one panel for everything memorization needs — on/off, how ayahs are hidden,
 * hiding the ayah being recited (tasmee'), repeat range with a pause, and the self-check.
 */
/** Reading Warsh (`warsh`: its ayahs), `count` and `visibleAyah` are its own numbers. */
export function MemoSheet({ surah, count, visibleAyah: onScreen, warsh, lastWord }: { surah: number; count: number; visibleAyah: number; warsh?: WarshAyah[]; /** Of an ayah of Hafs; looked up when it isn't given. */ lastWord?: (ayah: number) => number }) {
  const { t } = useTranslation();
  const open = useReaderUi((u) => u.memoOpen);
  const setUi = useReaderUi((u) => u.set);
  const visibleAyah = Math.min(useReaderUi((u) => u.memoFrom) ?? onScreen, count);
  const s = useSettings();
  const repeat = usePlayer((p) => p.repeat);
  const range = repeat.mode === "range" && (!repeat.surah || repeat.surah === surah);
  // Hiding the ayah being recited needs a recording that follows the ayah.
  const timed = usePlayer((p) => followsAyah(readingReciter(surah, p)));
  const close = () => setUi({ memoOpen: false, memoFrom: null });

  const start = () => {
    s.set({ hideText: true });
    const from = Math.min(range ? repeat.from : visibleAyah, count);
    void playSurah(surah, warsh ? warsh[from - 1].from : from, { warshAyah: warsh && from });
    close();
  };

  // Tasmee' by voice: the repeat range when one is set, else from the ayah on screen to the end of the surah.
  const byVoice = () => {
    const [from, to] = range ? [Math.min(repeat.from, count), Math.min(repeat.to, count)] : [visibleAyah, count];
    s.set({ hideText: true });
    const [first, last] = warsh ? [warsh[from - 1].from, warsh[to - 1].to] : [from, to];
    close();
    // It can open a sheet of its own: once this one is gone.
    afterClose(() => recite({ surah, from: first, to: last }, lastWord?.(last)));
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => (o ? setUi({ memoOpen: true }) : close())}
      title={t("memo.title")}
      // The actions stay in view on phones, below the settings (which scroll).
      footer={
        <div data-section="adhkar" className={`grid gap-2 ${s.hideText ? "min-[375px]:grid-cols-2" : ""} sm:flex sm:justify-end`}>
          {s.hideText && (
            // Everything revealed so far is hidden again: go over the same ayahs once more.
            <Button
              icon={<EyeOff size={16} strokeWidth={1.75} />}
              onClick={() => {
                useMemoReveal.getState().reset();
                close();
              }}
            >
              {t("memo.hideAgain")}
            </Button>
          )}
          <Button variant="primary" icon={<Play size={16} strokeWidth={1.75} />} onClick={start}>
            {t("memo.startRecitation")}
          </Button>
        </div>
      }
    >
      <div data-section="adhkar">
        <button type="button" onClick={byVoice} className="mb-2 flex w-full items-center gap-3 rounded-[var(--r-lg)] border border-transparent bg-accent-tint px-4 py-3 text-start text-on-tint transition-colors hover:border-accent">
          <Mic size={22} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
          <span>
            <span className="block text-[16px] font-medium">{t("recite.title")}</span>
            <span className="block text-[14px] leading-snug opacity-85">{t("recite.hint")}</span>
          </span>
        </button>
        <div className="border-b border-rule">
          <SoundsSwitch />
        </div>
        <div className="border-b border-rule">
          <Switch checked={s.hideText} onChange={(v) => s.set({ hideText: v })} label={t("memo.on")} hint={t("memo.onHint")} />
        </div>
        <div className="border-b border-rule py-4">
          <p className="mb-2 text-[14px] text-muted">{t("memo.style")}</p>
          <SegmentedControl<MemoStyle>
            stretch
            size="sm"
            label={t("memo.style")}
            value={s.memoStyle}
            onChange={(memoStyle) => s.set({ memoStyle })}
            options={[
              { value: "all", label: t("memo.styleAll") },
              { value: "firstWord", label: t("memo.styleFirstWord") },
              { value: "firstLetters", label: t("memo.styleFirstLetters") },
              { value: "blur", label: t("memo.styleBlur") },
            ]}
          />
        </div>
        <div className="border-b border-rule">
          <Switch
            checked={s.memoHideWhileReciting}
            onChange={(v) => s.set({ memoHideWhileReciting: v })}
            label={t("memo.hideWhileReciting")}
            hint={t("memo.hideWhileRecitingHint")}
          />
        </div>
        {/* Repeat range lives here too, so hide-while-reciting and repetition are set up together. */}
        {timed && <RepeatControls surah={surah} count={count} onScreen={visibleAyah} />}
        <div className="border-b border-rule">
          <Switch checked={s.memoSelfCheck} onChange={(v) => s.set({ memoSelfCheck: v })} label={t("memo.selfCheck")} hint={t("memo.selfCheckHint")} />
        </div>
      </div>

      <Link to="/library?tab=review" onClick={close} className="link mt-5 inline-flex text-[15px]">
        {t("memo.reviewList")}
        <Fwd />
      </Link>
    </Sheet>
  );
}

/** The visible state: "وضع الحفظ" with a one-tap exit (plum, the worship hue; gold stays for recitation). */
export function MemoChip({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const on = useSettings((s) => s.hideText);
  const set = useSettings((s) => s.set);
  if (!on) return null;
  return (
    <span data-section="adhkar" className={`inline-flex items-center rounded-full bg-accent-tint text-[13px] font-medium text-on-tint ${className}`}>
      <button type="button" className="min-h-9 ps-3 pe-1 pointer-coarse:min-h-11" onClick={() => useReaderUi.getState().set({ memoOpen: true })}>
        {t("memo.chip")}
      </button>
      <button
        type="button"
        aria-label={t("memo.exit")}
        title={t("memo.exit")}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-ink/[.08] pointer-coarse:h-11 pointer-coarse:w-11"
        onClick={() => set({ hideText: false })}
      >
        <X size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </span>
  );
}
