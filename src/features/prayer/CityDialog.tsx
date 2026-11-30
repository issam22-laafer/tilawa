import { useState } from "react";
import { useTranslation } from "react-i18next";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useUi } from "@/components/ui/uiStore";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useCitySearch } from "@/lib/api/geocode";
import { useDebounced } from "@/lib/useDebounced";
import { useSettings } from "@/features/settings/store";
import { useLocation, type Place } from "./locationStore";

export function CityDialog() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const open = useUi((s) => s.cityOpen);
  const setOpen = useUi((s) => s.setCityOpen);
  const recent = useLocation((s) => s.recent);
  const setPlace = useLocation((s) => s.setPlace);
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const { data, isFetching, isError, refetch } = useCitySearch(dq, lang);

  function choose(p: Place) {
    setPlace({ ...p, source: "manual" });
    setOpen(false);
    setQ("");
  }

  const rows = dq.trim().length >= 2 ? data ?? [] : [];

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/20" />
        <Dialog.Content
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
          <input
            autoFocus
            className="field mt-4 text-[17px]"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              const r = rows[0];
              if (e.key !== "Enter" || !r) return;
              e.preventDefault();
              choose({ name: r.name, country: r.country, countryCode: r.country_code, lat: r.latitude, lng: r.longitude, timezone: r.timezone, source: "manual" });
            }}
            enterKeyHint="search"
            placeholder={t("prayer.cityPlaceholder")}
            aria-label={t("prayer.cityPlaceholder")}
          />
          <div className="mt-2 min-h-6 text-[13px] text-muted" aria-live="polite">
            {isFetching && t("prayer.searching")}
            {isError && (
              <span className="text-error">
                {t("common.loadError")}{" "}
                <button type="button" className="link" onClick={() => refetch()}>
                  {t("common.retry")}
                </button>
              </span>
            )}
            {!isFetching && !isError && dq.trim().length >= 2 && rows.length === 0 && t("prayer.noCity")}
          </div>
          <ul>
            {rows.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="flex w-full items-baseline justify-between gap-4 border-b border-rule py-3 text-start hover:text-accent"
                  onClick={() =>
                    choose({
                      name: r.name,
                      country: r.country,
                      countryCode: r.country_code,
                      lat: r.latitude,
                      lng: r.longitude,
                      timezone: r.timezone,
                      source: "manual",
                    })
                  }
                >
                  <span>{r.name}</span>
                  <span className="text-[13px] text-muted">{[r.admin1, r.country].filter(Boolean).join("، ")}</span>
                </button>
              </li>
            ))}
          </ul>
          {rows.length === 0 && recent.length > 0 && (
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
