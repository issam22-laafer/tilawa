import { useQuery, keepPreviousData } from "@tanstack/react-query";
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
      ).then((d) => d.results ?? []),
    staleTime: 24 * 60 * 60 * 1000,
  });
}
