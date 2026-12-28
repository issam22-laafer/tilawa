import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { useNumber } from "@/lib/format";
import { useHabitFormat } from "./format";
import { habitIcon } from "./icons";
import { MAX_HABITS, PRESETS, dayKey, type Habit, type PresetKey } from "./logic";
import { useHabits } from "./store";

/** Chosen, not added yet, when the form of an own habit took the place of the suggestions: they are there on the way back. */
let waiting: PresetKey[] = [];

/** Suggestions as tiles, as many as one likes at once, or a habit of one's own. The button that adds them stays in sight. */
export function HabitPicker({ onOwn, onAdded, inSheet = false }: { onOwn: () => void; onAdded: (added: Habit[]) => void; inSheet?: boolean }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const fmt = useHabitFormat();
  const habits = useHabits((s) => s.habits);
  const save = useHabits((s) => s.save);
  const [picked, setChosen] = useState<PresetKey[]>(waiting);
  const chosen = picked.filter((k) => !habits.some((h) => h.preset === k));
  useEffect(() => {
    waiting = [];
  }, []);
  const left = PRESETS.filter((p) => !habits.some((h) => h.preset === p.key));
  const room = MAX_HABITS - habits.length - chosen.length;
  const full = () => toast(t("habits.full", { n: n(MAX_HABITS) }));
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;

  const toggle = (key: PresetKey) => {
    if (chosen.includes(key)) return setChosen(chosen.filter((k) => k !== key));
    if (room < 1) return full();
    setChosen([...chosen, key]);
  };
  const add = () => {
    const added = PRESETS.filter((p) => chosen.includes(p.key)).map((p): Habit => ({ id: crypto.randomUUID(), preset: p.key, days: p.days, time: p.time, created: dayKey(new Date()) }));
    added.forEach(save);
    setChosen([]);
    toast(t("habits.added", { count: added.length, n: n(added.length) }));
    onAdded(added);
  };

  return (
    <div className="@container">
      <button type="button" onClick={() => (room < 1 ? full() : onOwn())} className="press flex w-full items-center gap-4 rounded-[var(--r-lg)] border border-border bg-surface px-4 py-3 text-start hover:bg-surface-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
          <Plus size={20} strokeWidth={2} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-text">{t("habits.own")}</span>
          <span className="block text-[14px] text-text-2">{t("habits.ownHint")}</span>
        </span>
        <Chevron size={20} strokeWidth={1.6} className="shrink-0 text-text-3" aria-hidden="true" />
      </button>

      {(["worship", "daily"] as const).map((group) => {
        const list = left.filter((p) => p.group === group);
        if (!list.length) return null;
        return (
          <section key={group} aria-labelledby={`habits-${group}`} className="mt-6">
            <h3 id={`habits-${group}`} className="text-[15px] font-semibold text-text-2">
              {t(`habits.${group}`)}
            </h3>
            <ul className="mt-2 grid grid-cols-2 gap-2 @min-[480px]:grid-cols-3 @min-[880px]:grid-cols-4">
              {list.map((p) => {
                const Icon = habitIcon({ preset: p.key });
                const on = chosen.includes(p.key);
                return (
                  <li key={p.key}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(p.key)}
                      className={`press flex h-full min-h-[108px] w-full flex-col items-start rounded-[var(--r-lg)] border p-3 text-start transition-colors ${on ? "border-accent bg-accent-tint" : "border-border bg-surface hover:bg-surface-2"}`}
                    >
                      <span className="flex w-full items-start justify-between">
                        <Icon size={22} strokeWidth={1.6} className="text-accent" aria-hidden="true" />
                        <span className={`grid size-6 place-items-center rounded-full ${on ? "bg-accent text-on-accent" : "border border-border-input text-transparent"}`} aria-hidden="true">
                          <Check size={14} strokeWidth={3} />
                        </span>
                      </span>
                      <span className="mt-auto pt-2 text-[15px] leading-snug font-medium text-text">{t(`habits.preset_${p.key}`)}</span>
                      <span className="text-[13px] text-text-2">
                        {p.days.length < 7 ? fmt.days(p) : p.time ? <bdi>{fmt.time(p.time)}</bdi> : fmt.days(p)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {chosen.length > 0 && (
        <div className={`pointer-events-none sticky z-10 mt-4 flex justify-center ${inSheet ? "bottom-0" : "bottom-[calc(var(--dock-h,0px)+12px)]"}`}>
          <Button variant="primary" size="lg" icon={<Plus />} className="pointer-events-auto w-full max-w-[400px] shadow-2" onClick={add}>
            {t("habits.addCount", { count: chosen.length, n: n(chosen.length) })}
          </Button>
        </div>
      )}
    </div>
  );
}
