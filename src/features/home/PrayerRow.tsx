import { useTranslation } from "react-i18next";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";
import { useUi } from "@/components/ui/uiStore";
import { useNumber } from "@/lib/format";
import { buttonClass } from "@/components/ui/Button";
import { LocateFixed, MapPin } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";

export function LocationPrompt() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const setCityOpen = useUi((s) => s.setCityOpen);
  const geo = useGeoLocate(lang);
  const geoMessage =
    geo.status === "locating"
      ? t("prayer.locating")
      : geo.status === "denied"
        ? t("prayer.geoDenied")
        : geo.status === "unsupported"
          ? t("prayer.geoUnsupported")
          : null;
  return (
    <div className="card mt-5 max-w-[560px] p-4 md:p-5 text-[16px]" data-section="prayer">
      <p className="flex items-center gap-3 text-text-2">
        <IconBadge icon={MapPin} />
        {t("prayer.noLocation")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={buttonClass("primary", "sm")} onClick={geo.locate}>
          <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" />
          {t("prayer.useMyLocation")}
        </button>
        <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setCityOpen(true)}>
          <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
          {t("prayer.chooseCity")}
        </button>
      </div>
      {geoMessage && (
        <p className={`mt-2 text-[14px] ${geo.status === "locating" ? "text-text-2" : "text-warning"}`} role="status">
          {geoMessage}
        </p>
      )}
    </div>
  );
}
