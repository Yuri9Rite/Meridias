import type { Attraction, Coordinates } from "@/lib/types";

export interface AttractionsProvider {
  readonly name: string;
  search(center: Coordinates, city: string, opts?: { limit?: number; radiusMeters?: number }): Promise<Attraction[]>;
}