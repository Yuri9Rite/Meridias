/**
 * Shared TTL cache for external API responses (Nominatim, Overpass, OpenTripMap,
 * Wikipedia, exchange rates, AI estimates...). Server-only — uses the service
 * role client so client browsers cannot touch raw cached payloads.
 */
export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
): Promise<T> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    const { data } = await supabaseAdmin
      .from("api_cache")
      .select("payload, expires_at")
      .eq("cache_key", key)
      .maybeSingle();
    if (data && new Date(data.expires_at as string).getTime() > Date.now()) {
      return data.payload as T;
    }
  } catch (e) {
    console.warn("[cache] read failed", key, e);
  }

  const fresh = await fetcher();
  try {
    const expires_at = new Date(Date.now() + ttlSeconds * 1000).toISOString();
    await supabaseAdmin.from("api_cache").upsert({
      cache_key: key,
      payload: fresh as any,
      expires_at,
    });
  } catch (e) {
    console.warn("[cache] write failed", key, e);
  }
  return fresh;
}

export function cacheKey(...parts: (string | number | undefined | null)[]) {
  return parts.filter((p) => p !== undefined && p !== null && p !== "").join(":");
}