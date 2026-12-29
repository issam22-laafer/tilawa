import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { countryCode, countryName } from "@/lib/cities";
import { getJson } from "./http";

export interface GeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  country_code: string;
  country?: string;
  admin1?: string;
}

export function useCitySearch(query: string, lang: string) {
  const q = query.trim();
  return useQuery<GeoResult[]>({
    queryKey: ["geocode", q, lang],
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      getJson<{ results?: GeoResult[] }>(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=${lang}`,
        signal,
      ).then((d) =>
        (d.results ?? []).map((r) => {
          const cc = countryCode(r.country_code);
          if (cc === r.country_code) return cc === "PS" ? { ...r, country: countryName(cc, lang) } : r;
          return { ...r, country_code: cc, country: countryName(cc, lang), admin1: undefined };
        }),
      ),
    staleTime: 24 * 60 * 60 * 1000,
  });
}
