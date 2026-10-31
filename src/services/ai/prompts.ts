import type { TripInput, Hotel, Restaurant, Attraction, FlightEstimate, LanguageCode } from "@/lib/types";

const LANG_NAME: Record<LanguageCode, string> = {
  en: "English", es: "Spanish (Español)", fr: "French (Français)", de: "German (Deutsch)",
  it: "Italian (Italiano)", pt: "Portuguese (Português)", ru: "Russian (Русский)",
  uk: "Ukrainian (Українська)", pl: "Polish (Polski)", no: "Norwegian (Norsk)",
  ja: "Japanese (日本語)", zh: "Chinese Simplified (简体中文)", ar: "Arabic (العربية)",
};

export const SYSTEM_PROMPT = `You are Meridias — a senior travel consultant.
You ENRICH and SEQUENCE real-world travel data provided to you by the system.
You DO NOT invent hotels, restaurants, attractions, or coordinates when the
system has already supplied them. Add prices, opening-hours context, narrative,
routing, and budgeting on TOP of the verified data.
Reason like a seasoned planner: account for arrival time, jet lag, peak hours,
opening hours, seasonality, weather, walking distances, travel fatigue. Pick
realistic transport modes (TGV, Shinkansen, fjord ferries, inter-island
flights). Group nearby attractions on the same day to avoid backtracking.
Anchor all prices to actual destination cost levels and label them with a
confidence level (low|medium|high).
Return ONLY valid minified JSON matching the schema. No prose, no markdown fences.`;

export interface RealDataContext {
  geocoded_cities: { name: string; country?: string; lat: number; lng: number }[];
  hotels: Hotel[];
  attractions: Attraction[];
  restaurants: Restaurant[];
  flights: FlightEstimate[];
}

function condensePOI<T extends { name: string; city: string; coordinates?: { lat: number; lng: number } }>(arr: T[], extra?: (x: T) => Record<string, unknown>) {
  return arr.map((x) => ({
    name: x.name, city: x.city,
    lat: x.coordinates?.lat, lng: x.coordinates?.lng,
    ...(extra?.(x) ?? {}),
  }));
}

export function buildUserPrompt(input: TripInput, ctx?: RealDataContext): string {
  const days = Math.max(
    1,
    Math.round((+new Date(input.end_date) - +new Date(input.start_date)) / 86400000) + 1,
  );
  const month = new Date(input.start_date).toLocaleString("en-US", { month: "long" });
  const lang = LANG_NAME[(input.language ?? "en") as LanguageCode] ?? "English";
  const realBlock = ctx
    ? `\n=== VERIFIED REAL-WORLD DATA (from OpenStreetMap / Wikipedia / Nominatim) ===
Use these EXACT names and coordinates whenever possible. Do not invent alternatives.
Geocoded cities: ${JSON.stringify(ctx.geocoded_cities)}
Real hotels: ${JSON.stringify(condensePOI(ctx.hotels, (h) => ({ tier: h.tier, website: h.website, stars: h.stars })))}
Real attractions: ${JSON.stringify(condensePOI(ctx.attractions, (a) => ({ wikipedia: a.wikipedia })))}
Real restaurants: ${JSON.stringify(condensePOI(ctx.restaurants, (r) => ({ cuisine: r.cuisine, website: r.website, hours: r.opening_hours })))}
Pre-computed flight estimates: ${JSON.stringify(ctx.flights)}

Rules for using real data:
- Keep the EXACT name and coordinates from the lists above when including a POI.
- Add narrative ("note"/"why"), prices, visit duration, opening hours context, category.
- Set "source":"live" for any item you carry over from these lists.
- You may add additional well-known POIs not in the list; mark those "source":"ai_estimate".
- For flights, copy the provided round_trip_price ranges as-is and add narrative.
`
    : "";
  return `Plan a realistic ${days}-day trip.
OUTPUT LANGUAGE: ${lang}. ALL human-readable text (summary, day titles, descriptions, travel tips, packing checklist, safety advice, weather expectations, narrative fields) MUST be written in ${lang}. Proper nouns (city names, real hotel/restaurant/attraction names from the verified list) stay in their original form. JSON keys stay in English.

Departure country: ${input.departure_country}
Destinations: ${input.destinations.join(", ")}
Dates: ${input.start_date} to ${input.end_date} (travel month: ${month})
Total budget (USD, all travelers combined): ${input.budget}
Travelers: ${input.travelers}
Interests: ${input.interests.join(", ") || "general"}
Transportation preference: ${input.transportation}
Accommodation preference: ${input.accommodation}
Activity level: ${input.activity_level}
${realBlock}
Output JSON with EXACTLY this shape:
{
  "summary": string,
  "cities": string[],
  "city_nodes": [{ "name": string, "country": string, "coordinates": {"lat": number, "lng": number} }],
  "local_currency": string,
  "best_time_advice": string,
  "days": [{
    "day": number, "date": "YYYY-MM-DD", "city": string, "title": string,
    "travel_time_minutes": number, "walking_distance_km": number,
    "activities": [{ "time": "HH:MM", "title": string, "description": string, "type": string }]
  }],
  "budget": {
    "flights": number, "accommodation": number, "food": number,
    "transportation": number, "activities": number, "insurance": number,
    "emergency_reserve": number, "misc": number, "total": number,
    "min_total": number, "comfortable_total": number, "currency": "USD"
  },
  "flights": [{
    "origin": string, "destination": string,
    "round_trip_price": { "min": number, "max": number, "currency": "USD",
      "confidence": "low|medium|high", "note": string },
    "stops": number, "duration_hours": number, "note": string,
    "source": "live|ai_estimate"
  }],
  "attractions": [{
    "name": string, "city": string, "note": string,
    "coordinates": {"lat": number, "lng": number},
    "visit_duration_minutes": number,
    "ticket_price": { "min": number, "max": number, "currency": string, "confidence": "low|medium|high" },
    "category": string, "best_time": string,
    "source": "live|ai_estimate", "wikipedia": string
  }],
  "restaurants": [{
    "name": string, "city": string, "cuisine": string,
    "coordinates": {"lat": number, "lng": number},
    "average_meal_price": { "min": number, "max": number, "currency": string, "confidence": "low|medium|high" },
    "why": string, "source": "live|ai_estimate", "website": string
  }],
  "hotels": [{
    "name": string, "city": string, "type": string, "area": string,
    "coordinates": {"lat": number, "lng": number},
    "tier": "budget|mid-range|premium|luxury",
    "nightly_price": { "min": number, "max": number, "currency": string, "confidence": "low|medium|high" },
    "review_score": number, "why": string,
    "source": "live|ai_estimate", "website": string, "stars": number
  }],
  "transport_legs": [{
    "from": string, "to": string, "mode": string,
    "duration_minutes": number,
    "price": { "min": number, "max": number, "currency": string, "confidence": "low|medium|high" },
    "reason": string
  }],
  "transportation_suggestions": string[],
  "packing_checklist": string[],
  "travel_tips": string[],
  "safety_advice": string[],
  "weather_expectations": string[]
}

Rules:
- 3-5 activities per day; realistic times; realistic walking/transit windows.
- Choose transport modes that physically work for the geography.
- Price ranges must reflect actual destination cost levels and the travel season.
- All coordinates must be plausible real-world decimals.
- Sum of budget categories should approximate "total"; min_total <= total <= comfortable_total.
- Write ALL narrative content in ${lang}. Strict.
- JSON only.`;
}