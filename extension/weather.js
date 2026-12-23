/**
 * The weather of the chosen city, from Open-Meteo (free without a key for free apps without ads; data CC BY 4.0, credited
 * with a link wherever it shows). The one thing that leaves the device is the city's coordinates, at most once an hour.
 */
const HOUR = 3_600_000;

/** The WMO code as one of eight kinds, each with its icon and its word (w…). */
export function kindOf(code) {
  if (code <= 1) return "Clear";
  if (code === 2) return "Partly";
  if (code === 3) return "Cloudy";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code <= 67 || (code >= 80 && code <= 82)) return "Rain";
  if (code <= 86) return "Snow";
  return "Storm";
}

async function load(place) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: place.lat.toFixed(2),
    longitude: place.lng.toFixed(2),
    current: "temperature_2m,apparent_temperature,weather_code,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: place.tz,
    forecast_days: 7,
  });
  const res = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Open-Meteo: ${res.status}`);
  const { current, daily } = await res.json();
  return {
    now: { t: current.temperature_2m, feels: current.apparent_temperature, code: current.weather_code, day: !!current.is_day },
    days: daily.time.map((date, i) => ({ date, code: daily.weather_code[i], max: daily.temperature_2m_max[i], min: daily.temperature_2m_min[i], rain: daily.precipitation_probability_max[i] })),
  };
}

let going;
/** { now, days }, in °C: kept for an hour, and for six when there is no internet; undefined without either. */
export async function weatherOf(place) {
  const id = `${place.lat},${place.lng}`;
  const { weather } = await chrome.storage.local.get("weather");
  const kept = weather?.id === id ? weather : undefined;
  const age = Date.now() - (kept?.at ?? 0);
  if (kept && age >= 0 && age < HOUR) return kept;
  if (navigator.onLine) {
    try {
      if (going?.id !== id) going = { id, promise: load(place) };
      const fresh = { id, at: Date.now(), ...(await going.promise) };
      await chrome.storage.local.set({ weather: fresh });
      return fresh;
    } catch {
      // The last one, or none.
    } finally {
      going = undefined;
    }
  }
  return kept && age < 6 * HOUR ? kept : undefined;
}
