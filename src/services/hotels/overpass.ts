import { withCache, cacheKey } from "@/services/cache/serverCache";
import type { Coordinates, Hotel } from "@/lib/types";
import type { HotelsProvider } from "./types";

const OVERPASS = "https://overpass-api.de/api/interpreter";

function tierFromStars(stars?: number): Hotel["tier"] {
  if (!stars) return "mid-range";
  if (stars >= 5) return "luxury";
  if (stars >= 4) return "premium";
  if (stars >= 3) return "mid-range";
  return "budget";
}

export class OverpassHotelsProvider implements HotelsProvider {
  readonly name = "overpass";

  async search(center: Coordinates, city: string, opts: { limit?: number; radiusMeters?: number } = {}): Promise<Hotel[]> {
    const limit = opts.limit ?? 8;
    const radius = opts.radiusMeters ?? 6000;
    return withCache(cacheKey("hotels", city.toLowerCase(), center.lat.toFixed(3), center.lng.toFixed(3), radius), 60 * 60 * 24 * 7, async () => {
      const q = `[out:json][timeout:20];
(
  node["tourism"~"hotel|guest_house|hostel|apartment"](around:${radius},${center.lat},${center.lng});
  way["tourism"~"hotel|guest_house|hostel|apartment"](around:${radius},${center.lat},${center.lng});
);
out center ${limit * 4};`;
      try {
        const res = await fetch(OVERPASS, { method: "POST", headers: { "Content-Type": "text/plain" }, body: q });
        if (!res.ok) return [];
        const json: any = await res.json();
        const seen = new Set<string>();
        const out: Hotel[] = [];
        for (const el of json.elements ?? []) {
          const t = el.tags ?? {};
          const name = t.name as string | undefined;
          if (!name) continue;
          const k = name.toLowerCase();
          if (seen.has(k)) continue;
          seen.add(k);
          const lat = el.lat ?? el.center?.lat;
          const lng = el.lon ?? el.center?.lon;
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
          const stars = Number(t.stars) || undefined;
          out.push({
            name, city,
            type: t.tourism || "hotel",
            coordinates: { lat, lng },
            area: t["addr:suburb"] || t["addr:district"] || undefined,
            tier: tierFromStars(stars),
            stars,
            website: t.website || t["contact:website"] || undefined,
            source: "live",
          });
          if (out.length >= limit) break;
        }
        return out;
      } catch (e) {
        console.warn("[hotels/overpass] failed", e);
        return [];
      }
    });
  }
}

let _default: OverpassHotelsProvider | null = null;
export const hotelsProvider = (): HotelsProvider => (_default ??= new OverpassHotelsProvider());