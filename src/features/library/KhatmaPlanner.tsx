import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { TextToggle } from "@/components/ui/Controls";
import { Fwd } from "@/components/ui/Fwd";
import { localDay } from "@/features/adhkar/store";
import { TOTAL_PAGES, usePageStart } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { addDays, khatmaPercent, streak, todayWird, useKhatma } from "./khatma";

export function KhatmaPlanner() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const navigate = useNavigate();
  const k = useKhatma();
  const [days, setDays] = useState<number | "custom">(30);
  const [custom, setCustom] = useState(addDays(localDay(), 59));
  const w = k.plan ? todayWird(k.plan) : null;
  const start = usePageStart(w ? w.from : null);
  const fmtDate = (d: string) =>
    new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

  if (!k.plan)
    return (
      <div className="max-w-[560px] py-6">
        <p className="text-muted">{t("khatma.intro", { n: n(TOTAL_PAGES) })}</p>
        <div className="mt-6 text-[15px]">
          <div className="mb-2 text-[13px] text-muted">{t("khatma.target")}</div>
          <TextToggle<number | "custom">
            label={t("khatma.target")}
            value={days}
            onChange={setDays}
            options={[
              { value: 30, label: t("khatma.days", { n: n(30) }) },
              { value: 60, label: t("khatma.days", { n: n(60) }) },
              { value: 90, label: t("khatma.days", { n: n(90) }) },
              { value: "custom", label: t("khatma.customDate") },
            ]}
          />
          {days === "custom" && (
            <input
              type="date"
              className="field mt-4 max-w-[220px]"
              min={addDays(localDay(), 1)}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              aria-label={t("khatma.customDate")}
            />
          )}
        </div>
        <button
          type="button"
          className="mt-8 rounded-[4px] bg-ink px-5 py-2 text-bg"
          onClick={() => k.start(days === "custom" ? custom : addDays(localDay(), days - 1))}
        >
          {t("khatma.start")}
        </button>
      </div>
    );

  const plan = k.plan;
  const finished = plan.page > TOTAL_PAGES;
  const st = streak(plan);

  return (
    <div className="py-6">
      <div className="grid gap-px border-y border-rule bg-rule sm:grid-cols-3">
        <div className="bg-bg px-4 py-5">
          <div className="text-[13px] text-muted">{t("khatma.progress")}</div>
          <div className="mt-1 text-[24px] tabular-nums">{t("khatma.percent", { n: n(khatmaPercent(plan)) })}</div>
          <div className="text-[13px] text-muted">{t("khatma.pageOf", { page: n(Math.min(plan.page - 1, TOTAL_PAGES)), total: n(TOTAL_PAGES) })}</div>
        </div>
        <div className="bg-bg px-4 py-5">
          <div className="text-[13px] text-muted">{t("khatma.streak")}</div>
          <div className={`mt-1 text-[24px] tabular-nums ${st > 0 ? "text-accent" : ""}`}>{t("khatma.daysCount", { count: st, n: n(st) })}</div>
        </div>
        <div className="bg-bg px-4 py-5">
          <div className="text-[13px] text-muted">{t("khatma.targetDate")}</div>
          <div className="mt-1 text-[18px]">{fmtDate(plan.target)}</div>
          {w && !finished && <div className="text-[13px] text-muted">{t("khatma.daysLeft", { count: w.daysLeft, n: n(w.daysLeft) })}</div>}
        </div>
      </div>

      {finished ? (
        <p className="mt-8 font-display text-[26px] font-bold text-accent">{t("khatma.finished")}</p>
      ) : (
        w && (
          <div className="mt-8">
            <p className="text-[14px] text-muted">{t("khatma.today")}</p>
            <p className={`mt-1 font-display text-[30px] font-bold ${w.doneToday ? "text-accent" : ""}`}>
              {t("khatma.pages", { from: n(w.from), to: n(w.to) })}
            </p>
            <p className="text-[14px] text-muted">{t("khatma.perDay", { count: w.perDay, n: n(w.perDay) })}</p>
            <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              <button
                type="button"
                className="link"
                disabled={!start.data}
                onClick={() => {
                  const [s, a] = start.data!.split(":");
                  navigate(`/surah/${s}/${a}`);
                }}
              >
                {t("khatma.continue")}
                <Fwd />
              </button>
              {w.doneToday ? (
                <button type="button" className="link text-muted" onClick={k.undoToday}>
                  {t("khatma.undo")}
                </button>
              ) : (
                <button type="button" className="link" onClick={k.markToday}>
                  {t("khatma.markDone")}
                </button>
              )}
            </p>
          </div>
        )
      )}
      <p className="mt-10 text-[14px]">
        <button
          type="button"
          className="link text-muted"
          onClick={() => {
            if (confirm(t("khatma.cancelConfirm"))) k.cancel();
          }}
        >
          {t("khatma.cancel")}
        </button>
      </p>
    </div>
  );
}
