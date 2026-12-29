import { useState } from "react";
import { useLocation } from "./locationStore";
import { cityName, countryName, nearestCity } from "@/lib/cities";

type Status = "idle" | "locating" | "denied" | "unsupported";

/**
 * Explicit, user-initiated GPS lookup. If the user picks a city while this is
 * still running, the store revision changes and the GPS result is discarded —
 * a manual choice always wins. The place is named after the nearest town of the app's own list, so the position
 * never leaves the phone.
 */
export function useGeoLocate(lang: string) {
  const [status, setStatus] = useState<Status>("idle");

  function locate() {
    if (!("geolocation" in navigator)) return setStatus("unsupported");
    const startRevision = useLocation.getState().revision;
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        const near = await nearestCity(lat, lng).catch(() => null);
        const town = near && near.km < 100 ? near.city : null;
        if (useLocation.getState().revision !== startRevision) return setStatus("idle");
        useLocation.getState().setPlace({
          name: town ? cityName(town, lang) : `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
          country: town ? countryName(town.cc, lang) : undefined,
          countryCode: town?.cc,
          lat,
          lng,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          source: "gps",
        });
        setStatus("idle");
      },
      () => setStatus("denied"),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
    );
  }

  return { status, locate };
}
