import { withCache, cacheKey } from "@/services/cache/serverCache";
import type { GeocodeResult, GeocodingProvider } from "./types";

const UA = "Meridias/1.0 (travel planner; contact via project repo)";

export class NominatimGeocoder implements GeocodingProvider {
  readonly name = "nominatim";

  async geocode(query: string): Promise<GeocodeResult | null> {
    const q = query.trim();
    if (!q) return null;
    return withCache(cacheKey("geo", q.toLowerCase()), 60 * 60 * 24 * 30, async () => {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("q", q);
      url.searchParams.set("format", "json");
      url.searchParams.set("limit", "1");
      url.searchParams.set("accept-language", "en");
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      try {
        const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: ctrl.signal });
        if (!res.ok) return null;
        const rows: any[] = await res.json();
        const r = rows?.[0];
        if (!r) return null;
        return {
          query: q,
          name: r.display_name?.split(",")[0]?.trim() || q,
          country: r.display_name?.split(",").pop()?.trim(),
          coordinates: { lat: Number(r.lat), lng: Number(r.lon) },
          source: "nominatim",
        } satisfies GeocodeResult;
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    });
  }
}

let _default: NominatimGeocoder | null = null;
export const geocoder = (): GeocodingProvider => (_default ??= new NominatimGeocoder());