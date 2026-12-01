import { useTranslation } from "react-i18next";
import { Bookmark, Compass, Download, HandHeart, History, Info, Languages, NotebookPen, Palette, Settings, Smartphone, Target, CircleDot } from "lucide-react";
import { Group, Row } from "@/components/mobile/Grouped";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { useSettings } from "@/features/settings/store";
import { PageHeader } from "@/components/ui/Page";

/** "More" tab: everything that isn't a tab, as an inset-grouped list (replaces the website menu). */
export default function More() {
  const { t } = useTranslation();
  const installed = usePwa((s) => s.installed);
  const lang = useSettings((s) => s.lang);
  const theme = useSettings((s) => s.theme);
  const langName = { ar: "العربية", en: "English", fr: "Français" }[lang];
  const themeName = t(theme === "dark" ? "settings.dark" : theme === "light" ? "settings.light" : "settings.system");

  return (
    <section className="pb-6">
      <title>{`${t("nav.more")} | ${t("site.name")}`}</title>
      <PageHeader title={<>{t("nav.more")}</>} />

      <Group title={t("mobile.worship")}>
        <Row icon={HandHeart} title={t("nav.adhkar")} to="/adhkar" />
        <Row icon={CircleDot} title={t("tasbih.title")} to="/tasbih" />
        <Row icon={Compass} title={t("prayer.qibla")} to="/prayer-times/qibla" />
        <Row icon={Target} title={t("library.khatma")} to="/library?tab=khatma" />
      </Group>

      <Group title={t("nav.library")}>
        <Row icon={Bookmark} title={t("library.saved")} to="/library?tab=saved" />
        <Row icon={NotebookPen} title={t("library.notes")} to="/library?tab=notes" />
        <Row icon={History} title={t("library.history")} to="/library?tab=history" />
        <Row icon={Download} title={t("mobile.downloads")} to="/settings/offline" />
      </Group>

      <Group title={t("mobile.app")}>
        <Row icon={Settings} title={t("nav.settings")} to="/settings" />
        <Row icon={Palette} title={t("settings.theme")} trailing={themeName} to="/settings" />
        <Row icon={Languages} title={t("footer.language")} trailing={langName} to="/settings" />
        {!installed && <Row icon={Smartphone} title={t("mobile.install")} onClick={startInstall} />}
        <Row icon={Info} title={t("mobile.about")} to="/about" />
      </Group>
    </section>
  );
}
