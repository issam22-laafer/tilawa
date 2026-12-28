import { useSettings } from "@/features/settings/store";
import { cityName, countryName, distanceKm, loadCities } from "@/lib/cities";
import { useLocation, type Place } from "./locationStore";

/** The saved places in the language now chosen, as far as the app's own list has them; the rest keep their names. */
export async function renamePlaces(lang: string) {
  const { current } = useLocation.getState();
  if (!current) return;
  const cities = await loadCities();
  const named = (p: Place): Place => {
    // Found by GPS: the town it is in, not a district of it.
    const reach = p.source === "gps" ? 10 : 2;
    const near = cities.filter((c) => Math.abs(c.lat - p.lat) < 0.2 && Math.abs(c.lng - p.lng) < 0.4 && distanceKm(c.lat, c.lng, p.lat, p.lng) < reach);
    const city = near.sort((a, b) => distanceKm(a.lat, a.lng, p.lat, p.lng) - distanceKm(b.lat, b.lng, p.lat, p.lng))[0];
    return city ? { ...p, name: cityName(city, lang), country: countryName(city.cc, lang) } : p;
  };
  useLocation.setState((s) => ({ current: s.current && named(s.current), recent: s.recent.map(named) }));
}

/** From then on, at each change of language. */
export const followLanguage = () =>
  useSettings.subscribe((s, before) => {
    if (s.lang !== before.lang) void renamePlaces(s.lang).catch(() => {});
  });
