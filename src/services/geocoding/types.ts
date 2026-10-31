import type { Coordinates } from "@/lib/types";

export interface GeocodeResult {
  query: string;
  name: string;
  country?: string;
  coordinates: Coordinates;
  source: "nominatim" | "ai_estimate";
}

export interface GeocodingProvider {
  readonly name: string;
  geocode(query: string): Promise<GeocodeResult | null>;
}