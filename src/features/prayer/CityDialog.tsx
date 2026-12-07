import { Fragment, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SearchField, keepOpenWhileClearing } from "@/components/ui/SearchField";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, LocateFixed, X } from "lucide-react";
import { toast } from "@/components/ui/Toast";
import { useGeoLocate } from "./useGeoLocate";
import { useUi } from "@/components/ui/uiStore";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useCitySearch } from "@/lib/api/geocode";
import { cityName, countryName, distanceKm, loadCities, searchCities, type City } from "@/lib/cities";
import { useDebounced } from "@/lib/useDebounced";
import { useSettings } from "@/features/settings/store";
import { useLocation, type Place } from "./locationStore";
import { useBackCloses } from "@/components/ui/Sheet";
import { useIsMobile } from "@/lib/useIsMobile";

/** Shown before typing; matched against the bundled list by Latin name (largest match wins). */
const POPULAR = ["Mecca", "Medina", "Cairo", "Casablanca", "Rabat", "Riyadh", "Dubai", "Istanbul", "Algiers", "Tunis", "Amman", "Jakarta", "London", "Paris"];

/** Same city from two sources (or twice in one): rounded coordinates + name. */
const dedupeKey = (p: Place) => `${p.name.toLowerCase()}|${p.lat.toFixed(1)},${p.lng.toFixed(1)}`;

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
  useBackCloses(open, useIsMobile(), () => setOpen(false));
  const recent = useLocation((s) => s.recent);
  const current = useLocation((s) => s.current);
  const setPlace = useLocation((s) => s.setPlace);
  const geo = useGeoLocate(lang);
  // GPS success: close and confirm.
  useEffect(() => {
    if (!open) return;
    const at = useLocation.getState().revision;
    return useLocation.subscribe((s) => {
      if (s.revision !== at && s.current?.source === "gps") {
        setOpen(false);
        toast(t("prayer.setFor", { city: s.current.name }));
      }
    });
  }, [open, setOpen, t]);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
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

  const popular = useMemo<Row[]>(
    () =>
      cities
        ? POPULAR.map((name) => cities.find((c) => c.latin === name))
            .filter((c): c is City => !!c)
            .map((c) => ({
              id: `p-${c.lat},${c.lng}`,
              place: { name: cityName(c, lang), country: countryName(c.cc, lang), countryCode: c.cc, lat: c.lat, lng: c.lng, timezone: c.tz, source: "manual" as const },
              detail: countryName(c.cc, lang),
            }))
        : [],
    [cities, lang],
  );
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
    const seen = new Set<string>();
    return [...local, ...extra]
      .filter((r) => {
        const k = dedupeKey(r.place);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 10);
  }, [dq, cities, remote.data, lang]);

  function choose(p: Place) {
    setPlace({ ...p, source: "manual" });
    setOpen(false);
    setQ("");
    toast(t("prayer.setFor", { city: p.name }));
  }

  const searching = dq.trim().length >= 2;
  const recentIds = new Set(recent.map(dedupeKey));
  const list: Row[] = searching
    ? rows
    : [
        ...recent.map((r) => ({ id: `h-${r.lat},${r.lng}`, place: r, detail: r.country ?? "" })),
        ...popular.filter((p) => !recentIds.has(dedupeKey(p.place))),
      ];
  const activeIdx = Math.min(active, Math.max(0, list.length - 1));
  useEffect(() => setActive(0), [dq]);

  const isCurrent = (p: Place) => !!current && dedupeKey(current) === dedupeKey(p);
  const rowEl = (r: Row, i: number) => (
    <li key={r.id} role="option" id={`city-${i}`} aria-selected={i === activeIdx}>
      <button
        type="button"
        tabIndex={-1}
        className={`flex min-h-14 w-full items-center gap-3 rounded-[var(--r-md)] px-3 py-2 text-start ${i === activeIdx ? "bg-surface-2" : ""}`}
        onMouseEnter={() => setActive(i)}
        onClick={() => choose(r.place)}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-text">{r.place.name}</span>
          {r.detail && <span className="block truncate text-[14px] text-text-2">{r.detail}</span>}
        </span>
        {isCurrent(r.place) && <Check size={20} strokeWidth={2} className="shrink-0 text-accent" aria-label={t("prayer.current")} />}
      </button>
    </li>
  );
  const nRecent = searching ? 0 : recent.length;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-backdrop fixed inset-0 z-50 bg-[var(--backdrop)]" />
        <Dialog.Content
          onEscapeKeyDown={keepOpenWhileClearing}
          aria-describedby={undefined}
          data-section="prayer"
          className="sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-[var(--r-xl)] border border-border bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2 md:inset-x-4 md:top-[10vh] md:bottom-auto md:max-h-[80vh] md:max-w-[560px] md:rounded-[var(--r-xl)] md:p-6"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-[length:var(--fs-heading)] font-semibold">{t("prayer.cityTitle")}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label={t("nav.close")} className="-me-2">
                <X {...ICON} />
              </IconButton>
            </Dialog.Close>
          </div>
          <button
            type="button"
            onClick={geo.locate}
            disabled={geo.status === "locating"}
            className="press mt-3 flex min-h-14 w-full items-center gap-3 rounded-[var(--r-md)] px-3 py-2 text-start hover:bg-surface-2"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-md)] bg-accent-tint text-accent" aria-hidden="true">
              <LocateFixed size={20} strokeWidth={1.5} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-accent">{geo.status === "locating" ? t("prayer.locating") : t("prayer.useMyLocation")}</span>
              <span className="block text-[13px] text-text-3">{t("prayer.locationWhy")}</span>
            </span>
          </button>
          {(geo.status === "denied" || geo.status === "unsupported") && (
            <p className="mt-1 rounded-[var(--r-md)] bg-surface-2 px-3 py-2 text-[14px] text-text-2" role="status">
              {geo.status === "denied" ? t("prayer.geoBlocked") : t("prayer.geoUnsupported")}
            </p>
          )}
          <SearchField
            autoFocus
            className="mt-3"
            value={q}
            onValueChange={setQ}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const d = e.key === "ArrowDown" ? 1 : -1;
                const i = (activeIdx + d + list.length) % Math.max(1, list.length);
                setActive(i);
                document.getElementById(`city-${i}`)?.scrollIntoView({ block: "nearest" });
              } else if (e.key === "Enter" && list[activeIdx]) {
                e.preventDefault();
                choose(list[activeIdx].place);
              }
            }}
            label={t("prayer.cityPlaceholder")}
            role="combobox"
            aria-expanded={list.length > 0}
            aria-controls="city-list"
            aria-activedescendant={list.length ? `city-${activeIdx}` : undefined}
          />
          <div className="mt-2 min-h-6 px-1 text-[13px] text-text-3" aria-live="polite">
            {searching && online && remote.isFetching && t("prayer.searching")}
            {searching && !online && t("prayer.offlineCities")}
            {searching && cities && rows.length === 0 && !remote.isFetching && t("prayer.noCity")}
          </div>
          <ul id="city-list" role="listbox" aria-label={t("prayer.cityTitle")}>
            {list.map((r, i) => (
              <Fragment key={r.id}>
                {!searching && i === 0 && nRecent > 0 && <li role="presentation" className="mt-2 px-3 pb-1 text-[13px] font-medium text-text-3">{t("prayer.recent")}</li>}
                {!searching && i === nRecent && <li role="presentation" className="mt-3 px-3 pb-1 text-[13px] font-medium text-text-3">{t("prayer.popular")}</li>}
                {rowEl(r, i)}
              </Fragment>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
