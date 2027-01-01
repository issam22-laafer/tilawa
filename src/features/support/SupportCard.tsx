import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { buttonClass } from "@/components/ui/Button";
import { BRAND } from "@/config/brand";

/** Home: one quiet card in the page, never a popup. The longer words are in About (#support). */
export function SupportCard({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  if (!BRAND.supportUrl) return null;
  return (
    <aside data-section="honey" aria-labelledby="support-card-h" className={`flex flex-wrap items-center gap-4 rounded-[var(--r-lg)] bg-accent-tint p-4 md:px-7 md:py-5 ${className}`}>
      <IconBadge icon={Heart} />
      <div className="min-w-[180px] flex-1">
        <h2 id="support-card-h" className="font-semibold text-text">
          {t("support.title")}
        </h2>
        <p className="mt-0.5 text-[14px] leading-relaxed text-text-2">{t("support.hint")}</p>
      </div>
      <a href={BRAND.supportUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "md", "max-sm:w-full")}>
        {t("support.cta")}
      </a>
    </aside>
  );
}
