import type { TripInput, GeneratedItinerary, ItineraryDay } from "./types";

// Modular itinerary generator. Mock today; swap with an AI Gateway call later.
// Keep the signature stable so callers don't change.
export async function generateItinerary(input: TripInput): Promise<GeneratedItinerary> {
  // Simulated latency for UX consistency.
  await new Promise((r) => setTimeout(r, 800));

  const start = new Date(input.start_date);
  const end = new Date(input.end_date);
  const totalDays = Math.max(1, Math.round((+end - +start) / 86400000) + 1);

  const cities =
    input.destinations.length > 0
      ? input.destinations.flatMap((d) => d.split(",").map((c) => c.trim()).filter(Boolean))
      : ["Destination City"];

  const days: ItineraryDay[] = Array.from({ length: totalDays }, (_, i) => {
    const date = new Date(+start + i * 86400000);
    const city = cities[i % cities.length];
    return {
      day: i + 1,
      date: date.toISOString().slice(0, 10),
      city,
      title: i === 0 ? `Arrival in ${city}` : i === totalDays - 1 ? `Departure from ${city}` : `Exploring ${city}`,
      activities: dailyActivities(city, input, i),
    };
  });

  const perDay = input.budget / Math.max(totalDays, 1);
  const budget = {
    accommodation: Math.round(perDay * 0.4 * totalDays),
    food: Math.round(perDay * 0.25 * totalDays),
    transportation: Math.round(perDay * 0.18 * totalDays),
    activities: Math.round(perDay * 0.12 * totalDays),
    misc: Math.round(perDay * 0.05 * totalDays),
    total: Math.round(input.budget),
  };

  return {
    summary: `${totalDays}-day ${input.activity_level} trip from ${input.departure_country} to ${cities.join(", ")} for ${input.travelers} traveler${input.travelers > 1 ? "s" : ""}.`,
    cities,
    days,
    budget,
    attractions: cities.flatMap((c) => [
      { name: `${c} Old Town`, city: c, note: "Walkable historic core" },
      { name: `${c} Central Market`, city: c, note: "Local food & crafts" },
      { name: `${c} Viewpoint`, city: c, note: "Best at sunset" },
    ]),
    restaurants: cities.flatMap((c) => [
      { name: `Maison ${c}`, city: c, cuisine: "Local seasonal" },
      { name: `${c} Noodle Bar`, city: c, cuisine: "Casual" },
    ]),
    hotels: cities.map((c) => ({ name: `The ${c} ${capitalize(input.accommodation)}`, city: c, type: input.accommodation })),
    transportation_suggestions: [
      `Primary mode: ${input.transportation}`,
      "Pre-book inter-city tickets 1–2 weeks ahead",
      "Use offline maps for last-mile navigation",
    ],
    packing_checklist: [
      "Passport & travel insurance",
      "Universal power adapter",
      "Comfortable walking shoes",
      input.interests.includes("beaches") ? "Swimwear & sunscreen" : "Light layers",
      input.interests.includes("hiking") ? "Hiking boots & daypack" : "Day bag",
      "Reusable water bottle",
    ],
    travel_tips: [
      "Carry a small amount of local currency on arrival",
      "Save offline copies of bookings",
      `Tailor pace to ${input.activity_level} activity level`,
      "Eat where locals eat — avoid menus in 5 languages",
    ],
  };
}

function capitalize(s: string) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

function dailyActivities(city: string, input: TripInput, dayIdx: number) {
  const baseMorning = input.interests.includes("food")
    ? { time: "08:30", title: `Breakfast at ${city} café`, description: "Start slow with local pastries and coffee.", type: "food" }
    : { time: "08:30", title: `Walk through ${city} center`, description: "Get oriented with a slow morning walk.", type: "sightseeing" };

  const midday = input.interests.includes("museums")
    ? { time: "11:00", title: `${city} Museum visit`, description: "A curated 2-hour tour of key galleries.", type: "culture" }
    : input.interests.includes("nature")
    ? { time: "11:00", title: `${city} park & gardens`, description: "Open-air break with native flora.", type: "nature" }
    : { time: "11:00", title: `${city} landmark visit`, description: "Iconic site, best before crowds peak.", type: "sightseeing" };

  const afternoon = input.interests.includes("hiking")
    ? { time: "14:30", title: `Trail outside ${city}`, description: "Moderate elevation, ~3 hours round-trip.", type: "outdoor" }
    : input.interests.includes("shopping")
    ? { time: "14:30", title: `Boutiques in ${city}`, description: "Local designers and craft shops.", type: "shopping" }
    : { time: "14:30", title: `${city} neighborhood walk`, description: "Discover a quieter quarter on foot.", type: "sightseeing" };

  const evening = input.interests.includes("nightlife") && dayIdx > 0
    ? { time: "21:00", title: `${city} nightlife`, description: "Cocktail bar then live music venue.", type: "nightlife" }
    : { time: "19:30", title: `Dinner in ${city}`, description: "Reserved table at a neighborhood favourite.", type: "food" };

  return [baseMorning, midday, afternoon, evening];
}