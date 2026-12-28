import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Menu from "@/components/ui/dropdown";
import { BookOpen, Check, CircleDashed, MoreHorizontal, X, CalendarDays } from "lucide-react";
import { RadioList, SegmentedControl, Stepper, TextField } from "@/components/ui/Controls";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { CardLabel, ProgressRing } from "@/components/ui/Display";
import { ConfirmSheet } from "@/components/ui/Sheet";
import { MENU, MENU_ITEM, MENU_ITEM_DANGER } from "@/components/ui/menuStyle";
import { localDay } from "@/features/adhkar/store";
import { useLibrary } from "@/features/library/store";
import { TOTAL_PAGES, usePageStart } from "@/lib/api/quran";
import { dateLang, useNumber } from "@/lib/format";
import { addDays, khatmaPercent, todayWird, useKhatma } from "./khatma";

const dayMs = 86_400_000;
const parse = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const between = (a: string, b: string) => Math.round((parse(b) - parse(a)) / dayMs);

const isAfter = (d: string, today: string) => /^\d{4}-\d\d-\d\d$/.test(d) && parse(d) > parse(today);
/** "Thursday 31 December", with its year when it is another one. */
function useFullDate() {
  const { lang, digits } = useNumber();
  return (d: string) =>
    new Intl.DateTimeFormat(dateLang(lang), { weekday: "long", day: "numeric", month: "long", year: d.slice(0, 4) === localDay().slice(0, 4) ? undefined : "numeric", timeZone: "UTC", numberingSystem: digits }).format(new Date(`${d}T00:00:00Z`));
}

/** Setup form: plan by number of days, end date or daily amount; start from the beginning or where you stopped. */
function Setup() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const start = useKhatma((s) => s.start);
  const lastPage = useLibrary((s) => s.lastRead?.page);
  const today = localDay();
  const [by, setBy] = useState<"days" | "date" | "amount">("days");
  const [days, setDays] = useState(30);
  const [date, setDate] = useState(addDays(today, 30));
  const [perDay, setPerDay] = useState(20);
  const [from, setFrom] = useState<"start" | "stopped">("start");
  const [dateError, setDateError] = useState("");
  const fromPage = from === "stopped" && lastPage ? lastPage : 1;
  const remaining = TOTAL_PAGES - fromPage + 1;
  const total = by === "days" ? days : by === "date" ? (isAfter(date, today) ? between(today, date) + 1 : 1) : Math.ceil(remaining / perDay);
  const target = addDays(today, total - 1);
  const pages = Math.ceil(remaining / total);
  const fmt = useFullDate();
  const validDate = (v: string) => (isAfter(v, today) ? "" : t("khatma.dateError"));

  return (
    <div className="max-w-[560px]">
      <p className="text-text-2">{t("khatma.intro", { n: n(TOTAL_PAGES) })}</p>

      <p className="mt-6 mb-2 text-[14px] font-medium text-text-2">{t("khatma.planBy")}</p>
      <SegmentedControl
        stretch
        label={t("khatma.planBy")}
        value={by}
        onChange={setBy}
        options={[
          { value: "days", label: t("khatma.byDays") },
          { value: "date", label: t("khatma.byDate") },
          { value: "amount", label: t("khatma.byAmount") },
        ]}
      />

      {by === "days" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ChipRow label={t("khatma.byDays")}>
            {[7, 15, 30, 60].map((d) => (
              <Chip key={d} role="radio" selected={days === d} onClick={() => setDays(d)}>
                {t("khatma.daysCount", { count: d, n: n(d) })}
              </Chip>
            ))}
          </ChipRow>
          <Stepper label={t("khatma.byDays")} value={days} min={1} max={365} onChange={setDays} format={n} />
        </div>
      )}
      {by === "date" && (
        <div className="mt-4">
          <label htmlFor="kh-date" className="block text-[14px] font-medium text-text-2">
            {t("khatma.endDate")}
          </label>
          <input
            id="kh-date"
            type="date"
            className="input mt-2 w-full max-w-[240px]"
            min={addDays(today, 1)}
            value={date}
            aria-invalid={!!dateError}
            aria-describedby="kh-date-msg"
            onChange={(e) => {
              setDate(e.target.value);
              if (dateError && !validDate(e.target.value)) setDateError("");
            }}
            onBlur={() => setDateError(validDate(date))}
          />
          {dateError && (
            <p id="kh-date-msg" className="mt-2 text-[14px] text-danger" role="alert">
              {dateError}
            </p>
          )}
        </div>
      )}
      {by === "amount" && (
        <div className="mt-4 flex items-center gap-3">
          <Stepper label={t("khatma.pagesPerDay")} value={perDay} min={1} max={TOTAL_PAGES} onChange={setPerDay} format={n} />
          <span className="text-text-2">{t("khatma.pagesPerDay")}</span>
        </div>
      )}

      <p className="mt-6 mb-1 text-[14px] font-medium text-text-2">{t("khatma.startFrom")}</p>
      <RadioList<"start" | "stopped">
        label={t("khatma.startFrom")}
        value={from}
        onChange={setFrom}
        options={[
          { value: "start", label: t("khatma.fromStart") },
          ...(lastPage ? [{ value: "stopped" as const, label: t("khatma.fromStopped"), hint: t("home.page", { n: n(lastPage) }) }] : []),
        ]}
      />

      <p className="mt-6 rounded-[var(--r-md)] bg-surface-2 px-4 py-3 text-[15px] text-text" aria-live="polite">
        {t("khatma.preview", { n: n(pages), date: fmt(target) })}
      </p>
      <Button
        variant="primary"
        className="mt-4"
        onClick={() => {
          if (by === "date") {
            const e = validDate(date);
            setDateError(e);
            if (e) return;
          }
          start(target, fromPage);
        }}
      >
        {t("khatma.start")}
      </Button>
    </div>
  );
}

/** Another end date for the plan under way: what is left is spread over the new days. */
function MoveDate({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const fmt = useFullDate();
  const { plan, move } = useKhatma();
  const today = localDay();
  const [date, setDate] = useState(() => (plan && isAfter(plan.target, today) ? plan.target : addDays(today, 7)));
  if (!plan) return null;
  const valid = isAfter(date, today);
  const w = valid ? todayWird({ ...plan, target: date }) : null;
  return (
    <ConfirmSheet
      open
      form
      onOpenChange={(o) => !o && onClose()}
      title={t("khatma.move")}
      confirmLabel={t("common.save")}
      disabled={!valid}
      onConfirm={() => {
        move(date);
        onClose();
      }}
    >
      <TextField type="date" label={t("khatma.endDate")} min={addDays(today, 1)} value={date} error={valid ? "" : t("khatma.dateError")} onChange={(e) => setDate(e.target.value)} />
      {w && <p className="mt-3 text-[14px] text-text-2">{t("khatma.preview", { pages: t("khatma.perDay", { count: w.perDay, n: n(w.perDay) }), date: fmt(date) })}</p>}
    </ConfirmSheet>
  );
}

export function KhatmaPlanner() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const navigate = useNavigate();
  const k = useKhatma();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [moving, setMoving] = useState(false);
  // Today in the middle of the days, however long the plan.
  const showToday = useCallback((el: HTMLLIElement | null) => {
    const list = el?.parentElement;
    if (list) list.scrollLeft += el.getBoundingClientRect().left + el.offsetWidth / 2 - (list.getBoundingClientRect().left + list.offsetWidth / 2);
  }, []);
  const w = k.plan ? todayWird(k.plan) : null;
  const start = usePageStart(w ? w.from : null);

  if (!k.plan) return <Setup />;

  const plan = k.plan;
  const finished = plan.page > TOTAL_PAGES;
  const today = localDay();
  const totalDays = between(plan.start, plan.target) + 1;
  const dayN = Math.min(totalDays, between(plan.start, today) + 1);
  // Past its end date, the days go on until today; those marked are all there.
  const lastDone = Object.keys(plan.done).sort().at(-1) ?? plan.start;
  const shownDays = Math.max(totalDays, between(plan.start, finished ? lastDone : today) + 1);
  const strip = Array.from({ length: shownDays }, (_, i) => addDays(plan.start, i));
  const weekday = (d: string) => new Intl.DateTimeFormat(lang, { weekday: "narrow", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const STATE_ICON = { done: Check, missed: X, today: CircleDashed, upcoming: null } as const;

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-5">
          <ProgressRing value={khatmaPercent(plan)} size={120} label={t("library.khatma")}>
            <span className="text-[24px] font-semibold">{t("khatma.percent", { n: n(khatmaPercent(plan)) })}</span>
          </ProgressRing>
          <div>
            <p className="text-[length:var(--fs-heading)] font-semibold text-text">{t("khatma.dayOf", { d: n(dayN), total: n(totalDays) })}</p>
            {w && !finished && <p className="text-[14px] text-text-2">{t("khatma.daysLeft", { count: w.daysLeft, n: n(w.daysLeft) })}</p>}
          </div>
        </div>
        <Menu.Root>
          <Menu.Trigger asChild>
            <IconButton label={t("reader.more")}>
              <MoreHorizontal size={20} strokeWidth={1.5} />
            </IconButton>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content align="end" sideOffset={4} className={MENU}>
              {!finished && (
                <Menu.Item className={MENU_ITEM} onSelect={() => setMoving(true)}>
                  <CalendarDays size={20} strokeWidth={1.5} aria-hidden="true" />
                  {t("khatma.move")}
                </Menu.Item>
              )}
              <Menu.Item className={MENU_ITEM_DANGER} onSelect={() => setConfirmCancel(true)}>
                <X size={20} strokeWidth={1.5} aria-hidden="true" />
                {t("khatma.cancel")}
              </Menu.Item>
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      </div>

      {finished ? (
        <div className="card mt-6 p-4 md:p-5 text-center">
          <Check size={28} strokeWidth={1.75} className="mx-auto text-success" aria-hidden="true" />
          <p className="mt-3 text-[length:var(--fs-heading)] font-semibold">{t("khatma.finished")}</p>
        </div>
      ) : (
        w && (
          <div className="card mt-6 p-4 md:p-5">
            <CardLabel icon={BookOpen}>{t("khatma.today")}</CardLabel>
            {w.doneToday ? (
              <p className="mt-1 flex items-center gap-2 text-[18px] font-semibold text-success">
                <Check size={20} strokeWidth={2} aria-hidden="true" />
                {t("home.portionDone")}
              </p>
            ) : (
              <p className="mt-1 text-[22px] font-semibold text-text">{t("khatma.pages", { from: n(w.from), to: n(w.to) })}</p>
            )}
            <p className="text-[14px] text-text-2">{t("khatma.perDay", { count: w.perDay, n: n(w.perDay) })}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {!w.doneToday && (
                <Button
                  variant="primary"
                  disabled={!start.data}
                  onClick={() => {
                    const [s, a] = start.data!.split(":");
                    navigate(`/surah/${s}/${a}`);
                  }}
                >
                  {t("khatma.startReading")}
                </Button>
              )}
              {w.doneToday ? (
                <Button variant="ghost" onClick={() => k.undoToday()}>
                  {t("khatma.undo")}
                </Button>
              ) : (
                <Button variant="tonal" onClick={() => k.markToday()}>
                  {t("khatma.markDone")}
                </Button>
              )}
              {w.late && (
                <Button variant="ghost" onClick={() => setMoving(true)}>
                  {t("khatma.move")}
                </Button>
              )}
            </div>
          </div>
        )
      )}

      {/* The plan's days: icon and word per day (Done, Missed, Today, Upcoming). */}
      <ol className="relative -mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none]" aria-label={t("khatma.strip")}>
        {strip.map((d) => {
          const state = plan.done[d] ? "done" : d === today ? "today" : parse(d) < parse(today) ? "missed" : "upcoming";
          const Icon = STATE_ICON[state];
          return (
            <li
              key={d}
              ref={d === today ? showToday : undefined}
              title={t(`khatma.state_${state}`)}
              className={`flex w-10 shrink-0 flex-col items-center gap-1 rounded-[var(--r-sm)] py-1.5 text-[13px] ${state === "today" ? "bg-accent-tint text-accent" : "text-text-3"}`}
            >
              <span>{weekday(d)}</span>
              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${state === "done" ? "bg-accent text-on-accent" : "bg-surface-2"}`}>
                {Icon && <Icon size={14} strokeWidth={2} aria-hidden="true" />}
              </span>
              <span className="sr-only">{t(`khatma.state_${state}`)}</span>
            </li>
          );
        })}
      </ol>

      <ConfirmSheet open={confirmCancel} onOpenChange={setConfirmCancel} title={t("khatma.cancel")} confirmLabel={t("khatma.cancel")} cancelLabel={t("khatma.keep")} danger onConfirm={() => (k.cancel(), setConfirmCancel(false))}>
        {t("khatma.cancelConfirm")}
      </ConfirmSheet>
      {moving && <MoveDate onClose={() => setMoving(false)} />}
    </div>
  );
}
