// Open-Meteo weather service. Free, no API key.
// Modular: replace this provider without touching UI.

export interface WeatherSummary {
  source: "open-meteo";
  lat: number;
  lng: number;
  start_date: string;
  end_date: string;
  temp_min_c: number;
  temp_max_c: number;
  precipitation_mm: number;
  rain_days: number;
  sunrise?: string;
  sunset?: string;
  days: { date: string; tmin: number; tmax: number; precip_mm: number; weather_code: number }[];
}

const CACHE = new Map<string, { ts: number; data: WeatherSummary }>();
const TTL_MS = 1000 * 60 * 60 * 6; // 6h

export async function getWeather(
  lat: number,
  lng: number,
  start: string,
  end: string,
  signal?: AbortSignal,
): Promise<WeatherSummary | null> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}|${start}|${end}`;
  const cached = CACHE.get(key);
  if (cached && Date.now() - cached.ts < TTL_MS) return cached.data;

  // Clamp to forecast window (16 days ahead). For dates far in the future,
  // fall back to climate normals via month average — but Open-Meteo's
  // free endpoint is forecast only, so we just request what we can.
  const today = new Date();
  const startD = new Date(start);
  const endD = new Date(end);
  const maxAhead = new Date(today.getTime() + 15 * 86400000);
  const useStart = startD < today ? today : startD;
  const useEnd = endD > maxAhead ? maxAhead : endD;
  if (useEnd < useStart) return null;
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lng));
  url.searchParams.set("daily", "temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,sunrise,sunset");
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("start_date", fmt(useStart));
  url.searchParams.set("end_date", fmt(useEnd));

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const j: any = await res.json();
    const d = j.daily ?? {};
    const days = (d.time ?? []).map((date: string, i: number) => ({
      date,
      tmin: d.temperature_2m_min?.[i] ?? 0,
      tmax: d.temperature_2m_max?.[i] ?? 0,
      precip_mm: d.precipitation_sum?.[i] ?? 0,
      weather_code: d.weather_code?.[i] ?? 0,
    }));
    if (days.length === 0) return null;
    const summary: WeatherSummary = {
      source: "open-meteo",
      lat, lng,
      start_date: fmt(useStart),
      end_date: fmt(useEnd),
      temp_min_c: Math.min(...days.map((x: any) => x.tmin)),
      temp_max_c: Math.max(...days.map((x: any) => x.tmax)),
      precipitation_mm: days.reduce((a: number, x: any) => a + (x.precip_mm || 0), 0),
      rain_days: days.filter((x: any) => (x.precip_mm || 0) > 1).length,
      sunrise: d.sunrise?.[0],
      sunset: d.sunset?.[0],
      days,
    };
    CACHE.set(key, { ts: Date.now(), data: summary });
    return summary;
  } catch {
    return null;
  }
}

export function describeWeatherCode(code: number): string {
  // WMO weather interpretation codes (subset)
  if (code === 0) return "Clear";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  if (code <= 86) return "Snow showers";
  if (code <= 99) return "Thunderstorm";
  return "—";
}