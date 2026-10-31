import { withCache, cacheKey } from "@/services/cache/serverCache";
import type { Coordinates, Attraction } from "@/lib/types";
import type { AttractionsProvider } from "./types";

/** Free, no-key. MediaWiki geosearch — same data as Wikidata POIs. */
export class WikipediaAttractionsProvider implements AttractionsProvider {
  readonly name = "wikipedia";

  async search(center: Coordinates, city: string, opts: { limit?: number; radiusMeters?: number } = {}): Promise<Attraction[]> {
    const limit = opts.limit ?? 8;
    const radius = Math.min(opts.radiusMeters ?? 8000, 10000);
    return withCache(cacheKey("attr_wiki", city.toLowerCase(), center.lat.toFixed(3), center.lng.toFixed(3), radius), 60 * 60 * 24 * 14, async () => {
      const url = new URL("https://en.wikipedia.org/w/api.php");
      url.searchParams.set("action", "query");
      url.searchParams.set("list", "geosearch");
      url.searchParams.set("gscoord", `${center.lat}|${center.lng}`);
      url.searchParams.set("gsradius", String(radius));
      url.searchParams.set("gslimit", String(limit * 2));
      url.searchParams.set("format", "json");
      url.searchParams.set("origin", "*");
      try {
        const res = await fetch(url);
        if (!res.ok) return [];
        const json: any = await res.json();
        const pages: any[] = json?.query?.geosearch ?? [];
        const out: Attraction[] = [];
        for (const p of pages) {
          if (!p.title || /list of|cemetery|highway|district$/i.test(p.title)) continue;
          out.push({
            name: p.title,
            city,
            note: "Notable point of interest",
            coordinates: { lat: p.lat, lng: p.lon },
            wikipedia: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/\s+/g, "_"))}`,
            source: "live",
          });
          if (out.length >= limit) break;
        }
        return out;
      } catch (e) {
        console.warn("[attr/wiki] failed", e);
        return [];
      }
    });
  }
}

let _default: WikipediaAttractionsProvider | null = null;
export const attractionsProvider = (): AttractionsProvider => (_default ??= new WikipediaAttractionsProvider());