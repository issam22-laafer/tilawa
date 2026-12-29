import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useSettings } from "@/features/settings/store";
import { countryCode, countryName } from "@/lib/cities";

export interface Place {
  name: string;
  country?: string;
  countryCode?: string;
  lat: number;
  lng: number;
  timezone: string;
  source: "manual" | "gps";
}

interface LocationState {
  /** The single source of truth for "where am I" across the whole app. */
  current: Place | null;
  recent: Place[];
  /** Bumped on every change so stale async results (e.g. a slow GPS lookup) can detect they lost. */
  revision: number;
  setPlace: (p: Place) => void;
}

const samePlace = (a: Place, b: Place) => Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lng - b.lng) < 0.01;

/** A place saved before the country of its city was changed (countryCode in cities.ts). */
const inItsCountry = (p: Place): Place => {
  const cc = p.countryCode && countryCode(p.countryCode);
  return !cc || cc === p.countryCode ? p : { ...p, countryCode: cc, country: countryName(cc, useSettings.getState().lang) };
};

export const useLocation = create<LocationState>()(
  persist(
    (set) => ({
      current: null,
      recent: [],
      revision: 0,
      setPlace: (p) =>
        set((s) => ({
          current: p,
          revision: s.revision + 1,
          recent: [p, ...s.recent.filter((r) => !samePlace(r, p))].slice(0, 5),
        })),
    }),
    {
      name: "rahiquna-location",
      version: 3,
      migrate: (saved) => {
        const { current = null, recent = [] } = (saved ?? {}) as Partial<LocationState>;
        return { current: current && inItsCountry(current), recent: recent.map(inItsCountry) } as LocationState;
      },
      partialize: (s) => ({ current: s.current, recent: s.recent }),
    },
  ),
);
