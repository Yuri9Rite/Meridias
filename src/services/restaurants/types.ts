import type { Restaurant, Coordinates } from "@/lib/types";

export interface RestaurantsProvider {
  readonly name: string;
  search(center: Coordinates, city: string, opts?: { limit?: number; radiusMeters?: number }): Promise<Restaurant[]>;
}