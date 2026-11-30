import { useState } from "react";
import { useLocation } from "./locationStore";
import { getJson } from "@/lib/api/http";

type Status = "idle" | "locating" | "denied" | "unsupported";

interface BdcResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
  countryCode?: string;
}

/**
 * Explicit, user-initiated GPS lookup. If the user picks a city while this is
 * still running, the store revision changes and the GPS result is discarded —
 * a manual choice always wins.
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
        let info: BdcResponse = {};
        try {
          info = await getJson<BdcResponse>(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=${lang}`,
          );
        } catch {
          /* name is optional; coordinates are enough for timings */
        }
        if (useLocation.getState().revision !== startRevision) return setStatus("idle");
        useLocation.getState().setPlace({
          name: info.city || info.locality || info.principalSubdivision || `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
          country: info.countryName,
          countryCode: info.countryCode,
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
