import type { TripInput, GeneratedItinerary, AIProviderName } from "./types";
import type { RealDataContext } from "./prompts";

export interface AIProvider {
  readonly name: AIProviderName;
  readonly model: string;
  generate(input: TripInput, ctx?: RealDataContext): Promise<GeneratedItinerary>;
}

export function extractJson(raw: string): unknown {
  let s = raw.trim();
  if (s.startsWith("```")) {
    s = s.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  }
  const first = s.indexOf("{");
  const last = s.lastIndexOf("}");
  if (first >= 0 && last > first) s = s.slice(first, last + 1);
  return JSON.parse(s);
}