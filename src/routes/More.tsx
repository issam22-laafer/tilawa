import { useTranslation } from "react-i18next";
import { Bookmark, History, NotebookPen, Smartphone } from "lucide-react";
import { Group, Row } from "@/components/mobile/Grouped";
import { EXTRAS, SECTIONS, TABS, type Extra } from "@/components/layout/nav";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { PageHeader } from "@/components/ui/Page";

const inTabBar = new Set(TABS.map((t) => t.key));
const extras = (group: Extra["group"]) => EXTRAS.filter((x) => x.group === group);

/** "More" tab: destinations only, built from the nav config (sections not in the tab bar first). */
export default function More() {
  const { t } = useTranslation();
  const installed = usePwa((s) => s.installed);
  const library = SECTIONS.find((s) => s.key === "library")!;

  return (
    <section className="page pb-6">
      <title>{`${t("nav.more")} | ${t("site.name")}`}</title>
      <PageHeader title={<>{t("nav.more")}</>} />

      <Group title={t("nav.sections")}>
        {SECTIONS.filter((s) => !inTabBar.has(s.key) && s.key !== "library").map((s) => (
          <Row key={s.key} icon={s.icon} title={t(s.label)} to={s.to} section={s.key} />
        ))}
      </Group>

      <Group title={t("mobile.worship")}>
        {extras("worship").map((x) => (
          <Row key={x.key} icon={x.icon} title={t(x.label)} to={x.to} section={x.section} />
        ))}
      </Group>

      <Group title={t(library.label)} section="library">
        <Row icon={Bookmark} title={t("library.saved")} to="/library?tab=saved" />
        <Row icon={NotebookPen} title={t("library.notes")} to="/library?tab=notes" />
        <Row icon={History} title={t("library.history")} to="/library?tab=history" />
        {extras("library").map((x) => (
          <Row key={x.key} icon={x.icon} title={t(x.label)} to={x.to} section={x.section} />
        ))}
      </Group>

      <Group title={t("mobile.app")} section="neutral">
        {extras("app").map((x) => (
          <Row key={x.key} icon={x.icon} title={t(x.label)} to={x.to} />
        ))}
        {!installed && <Row icon={Smartphone} title={t("mobile.install")} onClick={startInstall} />}
      </Group>
    </section>
  );
}
