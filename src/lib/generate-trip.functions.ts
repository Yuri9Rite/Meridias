import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { TripInput, GeneratedItinerary, Hotel, Restaurant, Attraction, FlightEstimate } from "@/lib/types";
import { hashTripInput } from "@/lib/trip-hash";

export interface GenerateTripResult {
  tripId: string;
  itinerary: GeneratedItinerary;
  provider: string;
  model: string;
  cached: boolean;
}

export const generateTrip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: TripInput) => data)
  .handler(async ({ data, context }): Promise<GenerateTripResult> => {
    const { supabase, userId } = context;
    const input_hash = await hashTripInput(data);

    // Cache lookup — identical input by this user.
    const { data: existing } = await supabase
      .from("trips")
      .select("id, itinerary")
      .eq("user_id", userId)
      .eq("input_hash", input_hash)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing?.itinerary) {
      // Duplicate the cached row so the user owns a fresh trip record.
      const itinerary = existing.itinerary as unknown as GeneratedItinerary;
      const inserted = await insertTrip(supabase, userId, data, itinerary, input_hash);
      return { tripId: inserted.id, itinerary, provider: "cache", model: "cache", cached: true };
    }

    const ctx = await buildRealDataContext(data);
    const { generateWithFallback } = await import("@/services/ai/AIService");
    const { itinerary: ai, provider, model } = await generateWithFallback(data, ctx);
    const itinerary = mergeRealData(ai, ctx);
    const inserted = await insertTrip(supabase, userId, data, itinerary, input_hash);
    return { tripId: inserted.id, itinerary, provider, model, cached: false };
  });

async function buildRealDataContext(data: TripInput) {
  const [{ geocoder }, { hotelsProvider }, { attractionsProvider }, { restaurantsProvider }, { flightsProvider }] = await Promise.all([
    import("@/services/geocoding/nominatim"),
    import("@/services/hotels/overpass"),
    import("@/services/attractions/wikipedia"),
    import("@/services/restaurants/overpass"),
    import("@/services/flights/aiEstimate"),
  ]);

  const cities = data.destinations.flatMap((d) => d.split(",").map((c) => c.trim()).filter(Boolean));
  const geocoded: { name: string; country?: string; lat: number; lng: number }[] = [];
  const hotels: Hotel[] = [];
  const attractions: Attraction[] = [];
  const restaurants: Restaurant[] = [];

  await Promise.all(cities.map(async (city) => {
    try {
      const g = await geocoder().geocode(city);
      if (!g) return;
      geocoded.push({ name: g.name, country: g.country, lat: g.coordinates.lat, lng: g.coordinates.lng });
      const [hs, as, rs] = await Promise.all([
        hotelsProvider().search(g.coordinates, city).catch(() => []),
        attractionsProvider().search(g.coordinates, city).catch(() => []),
        restaurantsProvider().search(g.coordinates, city).catch(() => []),
      ]);
      hotels.push(...hs);
      attractions.push(...as);
      restaurants.push(...rs);
    } catch (e) {
      console.warn("[realdata] city failed", city, e);
    }
  }));

  const flightTargets = geocoded.length > 0 ? [geocoded[0].country || cities[0]] : cities.slice(0, 1);
  const flights: FlightEstimate[] = [];
  for (const dest of flightTargets) {
    const f = await flightsProvider().estimate({
      origin: data.departure_country,
      destination: dest,
      month: data.start_date,
      travelers: data.travelers,
    }).catch(() => null);
    if (f) flights.push(f);
  }

  return { geocoded_cities: geocoded, hotels, attractions, restaurants, flights };
}

function mergeRealData(ai: GeneratedItinerary, ctx: Awaited<ReturnType<typeof buildRealDataContext>>): GeneratedItinerary {
  const byName = <T extends { name: string }>(arr: T[]) =>
    new Map(arr.map((x) => [x.name.toLowerCase().trim(), x]));
  const hMap = byName(ctx.hotels);
  const aMap = byName(ctx.attractions);
  const rMap = byName(ctx.restaurants);

  const merge = <T extends { name: string; source?: any }>(item: T, real?: any): T => {
    if (!real) return { ...item, source: (item as any).source ?? "ai_estimate" };
    return {
      ...item,
      coordinates: real.coordinates ?? (item as any).coordinates,
      website: real.website ?? (item as any).website,
      wikipedia: real.wikipedia ?? (item as any).wikipedia,
      stars: real.stars ?? (item as any).stars,
      opening_hours: real.opening_hours ?? (item as any).opening_hours,
      source: "live",
    } as T;
  };

  return {
    ...ai,
    hotels: (ai.hotels ?? []).map((h) => merge(h, hMap.get(h.name.toLowerCase().trim()))),
    attractions: (ai.attractions ?? []).map((a) => merge(a, aMap.get(a.name.toLowerCase().trim()))),
    restaurants: (ai.restaurants ?? []).map((r) => merge(r, rMap.get(r.name.toLowerCase().trim()))),
    flights: (ai.flights ?? []).map((f) => ({ ...f, source: f.source ?? "ai_estimate" })),
  };
}

async function insertTrip(
  supabase: any,
  userId: string,
  data: TripInput,
  itinerary: GeneratedItinerary,
  input_hash: string,
) {
  const title = `${data.destinations[0] ?? "Trip"} · ${itinerary.days?.length ?? 0} days`;
  const { data: row, error } = await supabase
    .from("trips")
    .insert({
      user_id: userId,
      title,
      departure_country: data.departure_country,
      destinations: data.destinations,
      start_date: data.start_date,
      end_date: data.end_date,
      budget: data.budget,
      travelers: data.travelers,
      interests: data.interests,
      transportation: data.transportation,
      accommodation: data.accommodation,
      activity_level: data.activity_level,
      itinerary: itinerary as any,
      input_hash,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return row;
}