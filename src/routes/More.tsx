import { useTranslation } from "react-i18next";
import { CalendarDays, Database, Info, Mail, Settings, Share2, Shield, Smartphone, type LucideIcon } from "lucide-react";
import { SMALL_GRID, TileCard } from "@/components/ui/Card";
import { Group, Row } from "@/components/mobile/Grouped";
import { EXTRAS, SECTIONS } from "@/components/layout/nav";
import { toast } from "@/components/ui/Toast";
import { startInstall } from "@/features/pwa/InstallDialog";
import { HabitsCard } from "@/features/habits/HabitsCard";
import { usePwa } from "@/features/pwa/pwa";
import { PageHeader } from "@/components/ui/Page";
import { Wordmark } from "@/components/layout/Brand";
import { APP_VERSION } from "@/config/app";

const pick = (key: string) => [...SECTIONS, ...EXTRAS].find((x) => x.key === key)!;
// Everything without a tab of its own, three to a row: worship, then what is one's own, then the prayer tools.
const TILES: { key: string; to: string; label: string; icon: LucideIcon; section?: string }[] = [
  ...["adhkar", "sunan", "tasbih", "memo", "library", "khatma", "prayerLog"].map(pick),
  { key: "calendar", to: "/prayer-times/calendar", label: "prayer.monthly", icon: CalendarDays, section: "lapis" },
  pick("qibla"),
  pick("downloads"),
];

/** Phone "More" tab: the destinations without a tab, then the app pages. */
export default function More() {
  const { t } = useTranslation();
  const installed = usePwa((s) => s.installed);
  const share = async () => {
    const url = location.origin;
    if (navigator.share) await navigator.share({ title: t("site.name"), url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      toast(t("common.copied"));
    }
  };

  return (
    <section className="page pb-6">
      <title>{`${t("nav.more")} · ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <PageHeader title={t("nav.more")} />

      {/* The day's habits across the top: the one thing here that changes through the day. */}
      <HabitsCard className="mt-2 md:mt-4" />
      <ul className={`${SMALL_GRID} mt-2 [&_.ledger-cell]:min-h-[92px]`}>
        {TILES.map((x) => (
          <TileCard key={x.key} compact icon={x.icon} title={t(x.label)} to={x.to} section={x.section ?? x.key} />
        ))}
      </ul>

      <Group section="neutral">
        <Row icon={Settings} title={t("nav.settings")} to="/settings" />
        <Row icon={Info} title={t("mobile.about")} to="/about" />
        <Row icon={Shield} title={t("footer.privacy")} to="/about#privacy" />
        <Row icon={Database} title={t("footer.sources")} to="/about#sources" />
        <Row icon={Share2} title={t("mobile.shareApp")} onClick={() => void share()} />
        {!installed && <Row icon={Smartphone} title={t("mobile.install")} onClick={startInstall} />}
        <Row icon={Mail} title={t("settings.feedback")} onClick={() => (location.href = "mailto:issamlaafer509@gmail.com")} />
      </Group>
      {/* The brand line: wordmark, tagline, then the privacy note and the version. */}
      <div className="mt-10 flex flex-col items-center gap-2 text-center">
        <Wordmark size={24} />
        <p className="text-[14px] text-text-2">{t("site.tagline")}</p>
        <p className="text-[13px] text-text-3">
          {t("footer.localOnly")} · {t("footer.version", { v: APP_VERSION })}
        </p>
      </div>
    </section>
  );
}
