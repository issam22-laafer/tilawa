import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import { SectionHeader } from "@/components/ui/Page";
import { useNumber } from "@/lib/format";
import { PAGE_CITIES, pageCityName, type PageCity } from "./cityPages";

export function CityGrid({ cities }: { cities: PageCity[] }) {
  const { lang } = useNumber();
  return (
    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
      {cities.map((c) => (
        <li key={c.slug} className="border-b border-border">
          <Link to={`/prayer-times/${c.slug}`} className="flex min-h-12 items-center text-[15px] text-text hover:text-accent">
            {pageCityName(c, lang)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Every city that has its own page: the largest in view, the rest behind "all cities". */
export function CityLinks({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  return (
    <section aria-labelledby="cities-h" className={className}>
      <SectionHeader id="cities-h" title={t("prayerCity.cities")} />
      <CityGrid cities={PAGE_CITIES.slice(0, 12)} />
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-[15px] font-medium text-accent [&::-webkit-details-marker]:hidden">
          {t("prayerCity.all", { n: n(PAGE_CITIES.length) })}
          <ChevronDown size={18} strokeWidth={1.75} className="transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <CityGrid cities={PAGE_CITIES.slice(12)} />
      </details>
    </section>
  );
}
