import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Switch } from "@/components/ui/Controls";
import { WEEK, useHabitFormat } from "./format";
import { EVERY_DAY, dayKey, type Habit } from "./logic";
import { habitName, useHabits } from "./store";

/** What the form opens on: a habit to edit, a suggestion, or nothing yet. */
export type Draft = Partial<Habit> & Pick<Habit, "days" | "time">;

/** Add or edit a habit: its name, its days as seven circles, its reminder. */
export function HabitForm({ draft, onSaved, onDelete }: { draft: Draft; onSaved: (h: Habit) => void; onDelete: () => void }) {
  const { t } = useTranslation();
  const fmt = useHabitFormat();
  const save = useHabits((s) => s.save);
  const [name, setName] = useState(habitName(draft, t));
  const [days, setDays] = useState(draft.days);
  const [remind, setRemind] = useState(!!draft.time || !draft.id);
  const [time, setTime] = useState(draft.time ?? "20:00");
  const [tried, setTried] = useState(false);
  const nameError = tried && !name.trim() ? t("habits.nameError") : "";
  const daysError = tried && !days.length ? t("habits.daysError") : "";
  const everyDay = days.length === 7;

  const submit = () => {
    setTried(true);
    const own = name.trim();
    if (!own || !days.length) return;
    const h: Habit = {
      id: draft.id ?? crypto.randomUUID(),
      preset: draft.preset,
      // Left as suggested, it keeps following the language.
      name: draft.preset && own === t(`habits.preset_${draft.preset}`) ? undefined : own,
      days: [...days].sort(),
      time: remind ? time : null,
      created: draft.created ?? dayKey(new Date()),
    };
    save(h);
    onSaved(h);
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <label htmlFor="habit-name" className="block text-[14px] font-medium text-text-2">
        {t("habits.name")}
      </label>
      <input
        id="habit-name"
        className="input mt-2 w-full"
        value={name}
        maxLength={60}
        autoComplete="off"
        enterKeyHint="done"
        placeholder={t("habits.namePlaceholder")}
        data-autofocus={draft.preset || draft.id ? undefined : ""}
        aria-invalid={!!nameError}
        aria-describedby={nameError ? "habit-name-msg" : undefined}
        onChange={(e) => setName(e.target.value)}
      />
      {nameError && (
        <p id="habit-name-msg" className="mt-2 text-[14px] text-danger" role="alert">
          {nameError}
        </p>
      )}

      <div className="mt-5 flex min-h-11 items-center justify-between gap-3">
        <p id="habit-days" className="text-[14px] font-medium text-text-2">
          {t("habits.days")}
        </p>
        <Chip selected={everyDay} onClick={() => setDays(everyDay ? [] : EVERY_DAY)}>
          {t("habits.everyDay")}
        </Chip>
      </div>
      <div role="group" aria-labelledby="habit-days" className="mt-2 grid grid-cols-7 justify-items-center">
        {WEEK.map((d) => {
          const on = days.includes(d);
          return (
            <button key={d} type="button" aria-pressed={on} aria-label={fmt.dayName(d, "long")} onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])} className="press grid size-11 place-items-center rounded-full">
              <span className={`grid size-10 place-items-center rounded-full border text-[15px] font-medium transition-colors ${on ? "border-accent bg-accent text-on-accent" : "border-border-input text-text"}`}>{fmt.dayName(d, "narrow")}</span>
            </button>
          );
        })}
      </div>
      {daysError && (
        <p className="mt-2 text-[14px] text-danger" role="alert">
          {daysError}
        </p>
      )}

      <div className="mt-5">
        <Switch checked={remind} onChange={setRemind} label={t("habits.remind")} hint={t("habits.remindHint")} />
      </div>
      {remind && (
        <div className="mt-3">
          <label htmlFor="habit-time" className="block text-[14px] font-medium text-text-2">
            {t("habits.time")}
          </label>
          <input id="habit-time" type="time" required className="input mt-2 w-full max-w-[200px] tabular-nums" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} />
        </div>
      )}

      <Button variant="primary" size="lg" full type="submit" className="mt-7">
        {t("common.save")}
      </Button>
      {draft.id && (
        <Button variant="danger" size="lg" full icon={<Trash2 />} className="mt-2" onClick={onDelete}>
          {t("common.delete")}
        </Button>
      )}
    </form>
  );
}
