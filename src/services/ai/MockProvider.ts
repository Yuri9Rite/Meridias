import type { AIProvider } from "./AIProvider";
import { generateItinerary } from "@/lib/itinerary";
import type { TripInput, AIProviderName } from "./types";
import type { RealDataContext } from "./prompts";

export class MockProvider implements AIProvider {
  readonly name: AIProviderName = "mock";
  readonly model = "mock-v1";
  generate(input: TripInput, _ctx?: RealDataContext) {
    return generateItinerary(input);
  }
}