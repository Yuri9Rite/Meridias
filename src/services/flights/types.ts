import type { FlightEstimate } from "@/lib/types";

export interface FlightsProvider {
  readonly name: string;
  estimate(opts: { origin: string; destination: string; month: string; travelers: number }): Promise<FlightEstimate | null>;
}