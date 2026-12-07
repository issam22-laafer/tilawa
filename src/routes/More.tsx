import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Bookmark, History, NotebookPen, Smartphone, type LucideIcon } from "lucide-react";
import { Group, Row } from "@/components/mobile/Grouped";
import { EXTRAS, SECTIONS, TABS, type Extra } from "@/components/layout/nav";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { PageHeader } from "@/components/ui/Page";

const inTabBar = new Set(TABS.map((t) => t.key));
const extras = (group: Extra["group"]) => EXTRAS.filter((x) => x.group === group);

/** Destinations as coloured tiles (the same tint tiles as Home's quick access). */
function Tiles({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6 first:mt-2">
      <h2 className="mb-2 px-1 text-[13px] font-semibold text-muted">{title}</h2>
      <ul className="grid grid-cols-3 gap-3">{children}</ul>
    </section>
  );
}
function Tile({ icon: Icon, title, to, section }: { icon: LucideIcon; title: string; to: string; section?: string }) {
  return (
    <li data-section={section}>
      <Link to={to} className="tint-tile press flex h-full min-h-[96px] flex-col justify-between gap-3 p-3.5">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] bg-accent text-bg">
          <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="line-clamp-2 text-[14px] font-semibold leading-tight">{title}</span>
      </Link>
    </li>
  );
}

/** "More" tab: destinations only, built from the nav config (sections not in the tab bar first). */
export default function More() {
  const { t } = useTranslation();
  const installed = usePwa((s) => s.installed);
  const library = SECTIONS.find((s) => s.key === "library")!;

  return (
    <section className="page pb-6">
      <title>{`${t("nav.more")} | ${t("site.name")}`}</title>
      <PageHeader title={<>{t("nav.more")}</>} />

      <div className="mt-6">
        <Tiles title={t("mobile.worship")}>
          {SECTIONS.filter((s) => !inTabBar.has(s.key) && s.key !== "library").map((s) => (
            <Tile key={s.key} icon={s.icon} title={t(s.label)} to={s.to} section={s.key} />
          ))}
          {extras("worship").map((x) => (
            <Tile key={x.key} icon={x.icon} title={t(x.label)} to={x.to} section={x.section} />
          ))}
        </Tiles>
        <Tiles title={t(library.label)}>
          <Tile icon={Bookmark} title={t("library.saved")} to="/library?tab=saved" section="library" />
          <Tile icon={NotebookPen} title={t("library.notes")} to="/library?tab=notes" section="library" />
          <Tile icon={History} title={t("library.history")} to="/library?tab=history" section="library" />
          {extras("library").map((x) => (
            <Tile key={x.key} icon={x.icon} title={t(x.label)} to={x.to} section={x.section} />
          ))}
        </Tiles>
      </div>

      <Group title={t("mobile.app")} section="neutral">
        {extras("app").map((x) => (
          <Row key={x.key} icon={x.icon} title={t(x.label)} to={x.to} />
        ))}
        {!installed && <Row icon={Smartphone} title={t("mobile.install")} onClick={startInstall} />}
      </Group>
    </section>
  );
}
