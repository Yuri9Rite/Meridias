import { withCache, cacheKey } from "@/services/cache/serverCache";
import type { Coordinates, Restaurant } from "@/lib/types";
import type { RestaurantsProvider } from "./types";

const OVERPASS = "https://overpass-api.de/api/interpreter";

export class OverpassRestaurantsProvider implements RestaurantsProvider {
  readonly name = "overpass";

  async search(center: Coordinates, city: string, opts: { limit?: number; radiusMeters?: number } = {}): Promise<Restaurant[]> {
    const limit = opts.limit ?? 10;
    const radius = opts.radiusMeters ?? 4000;
    return withCache(cacheKey("rest", city.toLowerCase(), center.lat.toFixed(3), center.lng.toFixed(3), radius), 60 * 60 * 24 * 7, async () => {
      const q = `[out:json][timeout:20];
(
  node["amenity"~"restaurant|cafe|bistro"](around:${radius},${center.lat},${center.lng});
);
out ${limit * 4};`;
      try {
        const res = await fetch(OVERPASS, { method: "POST", headers: { "Content-Type": "text/plain" }, body: q });
        if (!res.ok) return [];
        const json: any = await res.json();
        const seen = new Set<string>();
        const out: Restaurant[] = [];
        for (const el of json.elements ?? []) {
          const t = el.tags ?? {};
          const name = t.name as string | undefined;
          if (!name) continue;
          const k = name.toLowerCase();
          if (seen.has(k)) continue;
          seen.add(k);
          if (!Number.isFinite(el.lat) || !Number.isFinite(el.lon)) continue;
          out.push({
            name, city,
            cuisine: t.cuisine || "local",
            coordinates: { lat: el.lat, lng: el.lon },
            website: t.website || t["contact:website"] || undefined,
            opening_hours: t.opening_hours || undefined,
            source: "live",
          });
          if (out.length >= limit) break;
        }
        return out;
      } catch (e) {
        console.warn("[rest/overpass] failed", e);
        return [];
      }
    });
  }
}

let _default: OverpassRestaurantsProvider | null = null;
export const restaurantsProvider = (): RestaurantsProvider => (_default ??= new OverpassRestaurantsProvider());