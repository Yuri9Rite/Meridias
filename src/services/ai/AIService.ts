import type { AIProvider } from "./AIProvider";
import { GeminiProvider } from "./GeminiProvider";
import { OpenRouterProvider } from "./OpenRouterProvider";
import { MockProvider } from "./MockProvider";
import { AIError, type AIProviderName, type GeneratedItinerary, type TripInput } from "./types";
import type { RealDataContext } from "./prompts";

// Server-only factory. Order: configured primary → fallback → mock (last resort).
export function getProviderChain(): AIProvider[] {
  const preferred = (process.env.AI_PROVIDER ?? "gemini") as AIProviderName;
  const geminiKey = process.env.GEMINI_API_KEY ?? "";
  const openrouterKey = process.env.OPENROUTER_API_KEY ?? "";

  const chain: AIProvider[] = [];
  const tryAdd = (name: AIProviderName) => {
    try {
      if (name === "gemini" && geminiKey) chain.push(new GeminiProvider(geminiKey));
      else if (name === "openrouter" && openrouterKey) chain.push(new OpenRouterProvider(openrouterKey));
      else if (name === "mock") chain.push(new MockProvider());
    } catch { /* missing key — skip */ }
  };

  tryAdd(preferred);
  for (const p of ["gemini", "openrouter"] as AIProviderName[]) {
    if (!chain.find((c) => c.name === p)) tryAdd(p);
  }
  // Always include mock so the app never hard-fails in dev.
  if (!chain.find((c) => c.name === "mock")) chain.push(new MockProvider());
  return chain;
}

export async function generateWithFallback(input: TripInput, ctx?: RealDataContext): Promise<{
  itinerary: GeneratedItinerary;
  provider: AIProviderName;
  model: string;
}> {
  const chain = getProviderChain();
  let lastErr: unknown;
  for (const provider of chain) {
    try {
      const itinerary = await provider.generate(input, ctx);
      return { itinerary, provider: provider.name, model: provider.model };
    } catch (e) {
      lastErr = e;
      console.error(`[AI] ${provider.name} failed:`, e);
    }
  }
  throw lastErr instanceof AIError ? lastErr : new AIError("All AI providers failed", "unknown");
}