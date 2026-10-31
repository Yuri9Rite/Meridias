import type { Hotel, Coordinates } from "@/lib/types";

export interface HotelsProvider {
  readonly name: string;
  search(center: Coordinates, city: string, opts?: { limit?: number; radiusMeters?: number }): Promise<Hotel[]>;
}