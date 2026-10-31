import type { FlightEstimate } from "@/lib/types";
import type { FlightsProvider } from "./types";

/**
 * Heuristic estimator — no external API.
 * Replaceable with an Amadeus/Skyscanner provider implementing the same interface.
 */

const REGION_BASE: Record<string, number> = {
  "north_america-north_america": 350,
  "north_america-europe": 700,
  "north_america-asia": 1100,
  "europe-europe": 220,
  "europe-asia": 750,
  "asia-asia": 380,
  default: 650,
};

const REGION_BY_COUNTRY: Record<string, string> = {
  "united states": "north_america", usa: "north_america", canada: "north_america", mexico: "north_america",
  "united kingdom": "europe", uk: "europe", france: "europe", spain: "europe", italy: "europe",
  germany: "europe", netherlands: "europe", portugal: "europe", greece: "europe", switzerland: "europe",
  ireland: "europe", norway: "europe", sweden: "europe", denmark: "europe", finland: "europe",
  poland: "europe", ukraine: "europe", russia: "europe", turkey: "europe",
  japan: "asia", china: "asia", "south korea": "asia", korea: "asia", thailand: "asia",
  vietnam: "asia", indonesia: "asia", india: "asia", singapore: "asia", philippines: "asia",
  australia: "oceania", "new zealand": "oceania",
  brazil: "south_america", argentina: "south_america", chile: "south_america", peru: "south_america",
  morocco: "africa", egypt: "africa", "south africa": "africa", kenya: "africa",
};

const region = (c: string) => REGION_BY_COUNTRY[c.trim().toLowerCase()] ?? "default";

const MONTH_MULT: Record<string, number> = {
  "01": 0.95, "02": 0.9, "03": 1.0, "04": 1.05, "05": 1.1, "06": 1.25,
  "07": 1.4, "08": 1.4, "09": 1.05, "10": 1.0, "11": 0.95, "12": 1.2,
};

export class AIEstimateFlightsProvider implements FlightsProvider {
  readonly name = "ai_estimate";

  async estimate({ origin, destination, month, travelers }: {
    origin: string; destination: string; month: string; travelers: number;
  }): Promise<FlightEstimate | null> {
    if (!origin || !destination) return null;
    if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) return null;
    const a = region(origin); const b = region(destination);
    const baseKey = [a, b].sort().join("-");
    const base = REGION_BASE[baseKey] ?? REGION_BASE[`${a}-${b}`] ?? REGION_BASE.default;
    const mm = month.length >= 7 ? month.slice(5, 7) : "06";
    const mult = MONTH_MULT[mm] ?? 1;
    const perPax = Math.round(base * mult);
    const min = Math.round(perPax * 0.75) * travelers;
    const max = Math.round(perPax * 1.45) * travelers;
    const confidence = a === b ? "medium" : (baseKey in REGION_BASE ? "medium" : "low");
    return {
      origin, destination,
      round_trip_price: {
        min, max, currency: "USD",
        confidence: confidence as any,
        note: "Estimated — based on region, season, and travelers. No live pricing.",
      },
      stops: a === b ? 0 : 1,
      duration_hours: a === b ? 2 : (a === "north_america" && b === "europe") ? 9 : 12,
      source: "ai_estimate",
    };
  }
}

let _default: AIEstimateFlightsProvider | null = null;
export const flightsProvider = (): FlightsProvider => (_default ??= new AIEstimateFlightsProvider());