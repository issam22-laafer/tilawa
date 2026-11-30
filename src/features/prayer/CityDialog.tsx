import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SearchField, keepOpenWhileClearing } from "@/components/ui/SearchField";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useUi } from "@/components/ui/uiStore";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useCitySearch } from "@/lib/api/geocode";
import { cityName, countryName, distanceKm, loadCities, searchCities, type City } from "@/lib/cities";
import { useDebounced } from "@/lib/useDebounced";
import { useSettings } from "@/features/settings/store";
import { useLocation, type Place } from "./locationStore";

interface Row {
  id: string;
  place: Place;
  detail: string;
}

/** City picker: the bundled list works offline; online, Open-Meteo adds anything it lacks. */
export function CityDialog() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const open = useUi((s) => s.cityOpen);
  const setOpen = useUi((s) => s.setCityOpen);
  const recent = useLocation((s) => s.recent);
  const setPlace = useLocation((s) => s.setPlace);
  const [q, setQ] = useState("");
  const [cities, setCities] = useState<City[] | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const dq = useDebounced(q, 250);
  const remote = useCitySearch(online ? dq : "", lang);

  useEffect(() => {
    if (open && !cities) void loadCities().then(setCities).catch(() => setCities([]));
  }, [open, cities]);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);

  const rows = useMemo<Row[]>(() => {
    if (dq.trim().length < 2) return [];
    const local: Row[] = searchCities(cities ?? [], dq).map((c) => ({
      id: `l-${c.lat},${c.lng}`,
      place: { name: cityName(c, lang), country: countryName(c.cc, lang), countryCode: c.cc, lat: c.lat, lng: c.lng, timezone: c.tz, source: "manual" },
      detail: countryName(c.cc, lang),
    }));
    const extra: Row[] = (remote.data ?? [])
      .filter((r) => !local.some((l) => distanceKm(l.place.lat, l.place.lng, r.latitude, r.longitude) < 15))
      .map((r) => ({
        id: `r-${r.id}`,
        place: { name: r.name, country: r.country, countryCode: r.country_code, lat: r.latitude, lng: r.longitude, timezone: r.timezone, source: "manual" },
        detail: [r.admin1, r.country].filter(Boolean).join("، "),
      }));
    return [...local, ...extra].slice(0, 10);
  }, [dq, cities, remote.data, lang]);

  function choose(p: Place) {
    setPlace({ ...p, source: "manual" });
    setOpen(false);
    setQ("");
  }

  const searching = dq.trim().length >= 2;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/20" />
        <Dialog.Content
          onEscapeKeyDown={keepOpenWhileClearing}
          aria-describedby={undefined}
          className="surface fixed inset-x-4 top-[10vh] z-50 mx-auto max-h-[75vh] max-w-[480px] overflow-y-auto p-6"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="font-display text-[24px] font-bold">{t("prayer.cityTitle")}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label={t("nav.close")} className="-me-2">
                <X {...ICON} />
              </IconButton>
            </Dialog.Close>
          </div>
          <SearchField
            autoFocus
            size="lg"
            className="mt-4"
            value={q}
            onValueChange={setQ}
            onKeyDown={(e) => {
              if (e.key === "Enter" && rows[0]) {
                e.preventDefault();
                choose(rows[0].place);
              }
            }}
            label={t("prayer.cityPlaceholder")}
          />
          <div className="mt-2 min-h-6 text-[13px] text-muted" aria-live="polite">
            {searching && online && remote.isFetching && t("prayer.searching")}
            {searching && !online && t("prayer.offlineCities")}
            {searching && cities && rows.length === 0 && !remote.isFetching && t("prayer.noCity")}
          </div>
          <ul>
            {rows.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="flex w-full items-baseline justify-between gap-4 border-b border-rule py-3 text-start hover:text-accent"
                  onClick={() => choose(r.place)}
                >
                  <span>{r.place.name}</span>
                  <span className="text-[13px] text-muted">{r.detail}</span>
                </button>
              </li>
            ))}
          </ul>
          {!searching && recent.length > 0 && (
            <>
              <h3 className="mt-4 text-[13px] text-muted">{t("prayer.recent")}</h3>
              <ul>
                {recent.map((r) => (
                  <li key={`${r.lat},${r.lng}`}>
                    <button
                      type="button"
                      className="flex w-full items-baseline justify-between gap-4 border-b border-rule py-3 text-start hover:text-accent"
                      onClick={() => choose(r)}
                    >
                      <span>{r.name}</span>
                      <span className="text-[13px] text-muted">{r.country}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
