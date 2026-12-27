import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/ui/Page";
import { HabitTracker } from "@/features/habits/HabitTracker";

/** /habits: the tracker on a page of its own, where its reminders lead. The Library shows the same one. */
export default function Habits() {
  const { t } = useTranslation();
  return (
    <section className="page mx-auto max-w-[720px]" data-section="green">
      <title>{`${t("habits.title")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("habits.metaDescription")} />
      <PageHeader title={t("habits.title")} className="mb-3" />
      <HabitTracker />
      <p className="mt-8 text-[13px] leading-[1.6] text-text-2">{t("habits.private")}</p>
    </section>
  );
}
