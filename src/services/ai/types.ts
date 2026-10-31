import type { TripInput, GeneratedItinerary } from "@/lib/types";

export type AIProviderName = "gemini" | "openrouter" | "mock";

export interface AIGenerateResult {
  itinerary: GeneratedItinerary;
  provider: AIProviderName;
  model: string;
  cached: boolean;
}

export type { TripInput, GeneratedItinerary };

export class AIError extends Error {
  constructor(message: string, public readonly code:
    | "timeout" | "rate_limit" | "network" | "invalid_json"
    | "missing_key" | "provider_error" | "unauthorized" | "unknown") {
    super(message);
    this.name = "AIError";
  }
}