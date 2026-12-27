import { useTranslation } from "react-i18next";
import { Minus, Plus } from "lucide-react";
import { BackLink, PageHeader, SectionHeader } from "@/components/ui/Page";
import { IconButton } from "@/components/ui/IconButton";
import { Note } from "@/components/ui/Display";
import { DayPrayers } from "@/features/habits/DayPrayers";
import { usePrayerLog } from "@/features/prayer/logStore";
import { FIVE, type Prayer5 } from "@/features/prayer/prayerStore";
import { useNumber } from "@/lib/format";

/** /prayer-times/log — the prayers of each day with their sunnah prayers, and a count of the missed ones to make up. */
export default function PrayerLog() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const { qada, addQada } = usePrayerLog();
  const totalQada = FIVE.reduce((a, k) => a + (qada[k] ?? 0), 0);
  const name = (k: Prayer5) => t(`prayer.${k.toLowerCase()}`);

  return (
    <section className="page mx-auto max-w-[var(--w-reading)]">
      <title>{`${t("log.title")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("log.metaDescription")} />
      <BackLink to="/prayer-times" label={t("nav.prayer")} />
      <PageHeader title={t("log.title")} subtitle={t("log.subtitle")} />

      <DayPrayers />

      {/* Qada: a counter per prayer, up when one is missed, down when one is made up. */}
      <SectionHeader className="mt-10" title={t("log.qada")} />
      <p className="-mt-1 mb-4 text-[14px] leading-[1.7] text-text-2">{t("log.qadaHint")}</p>
      <ul className="overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
        {FIVE.map((k) => (
          <li key={k} className="flex min-h-16 items-center gap-2 border-b border-border ps-4 pe-2 last:border-b-0 md:ps-5">
            <span className="min-w-0 flex-1 text-text">{name(k)}</span>
            <IconButton label={t("log.madeUp", { name: name(k) })} onClick={() => addQada(k, -1)} disabled={!qada[k]}>
              <Minus size={18} strokeWidth={1.8} />
            </IconButton>
            <output className="w-12 text-center font-display text-[24px] font-bold tabular-nums text-text" aria-live="polite">
              {n(qada[k] ?? 0)}
            </output>
            <IconButton label={t("log.addMissed", { name: name(k) })} onClick={() => addQada(k, 1)}>
              <Plus size={18} strokeWidth={1.8} />
            </IconButton>
          </li>
        ))}
        <li className="flex min-h-14 items-center justify-between bg-surface-2 px-4 text-[14px] md:px-5">
          <span className="text-text-2">{t("log.qadaTotal")}</span>
          <span className="font-semibold tabular-nums text-text">{n(totalQada)}</span>
        </li>
      </ul>
      <Note className="mt-4">{t("log.private")}</Note>
    </section>
  );
}
