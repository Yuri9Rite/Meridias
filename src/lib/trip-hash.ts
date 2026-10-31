import type { TripInput } from "./types";

// Stable canonical hash of trip inputs for cache lookup.
export async function hashTripInput(input: TripInput): Promise<string> {
  const canonical = JSON.stringify({
    d: input.departure_country.trim().toLowerCase(),
    dest: [...input.destinations].map((s) => s.trim().toLowerCase()).sort(),
    s: input.start_date,
    e: input.end_date,
    b: input.budget,
    t: input.travelers,
    i: [...input.interests].sort(),
    tr: input.transportation,
    a: input.accommodation,
    al: input.activity_level,
  });
  const buf = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}