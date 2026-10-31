import type { AIProvider } from "./AIProvider";
import { extractJson } from "./AIProvider";
import { AIError, type AIProviderName, type GeneratedItinerary, type TripInput } from "./types";
import { SYSTEM_PROMPT, buildUserPrompt, type RealDataContext } from "./prompts";

// Server-side fallback. Reads OPENROUTER_API_KEY from server env (never VITE_*).
export class OpenRouterProvider implements AIProvider {
  readonly name: AIProviderName = "openrouter";
  readonly model: string;

  constructor(private readonly apiKey: string, model = "deepseek/deepseek-chat-v3.1:free") {
    if (!apiKey) throw new AIError("Missing OPENROUTER_API_KEY", "missing_key");
    this.model = model;
  }

  async generate(input: TripInput, ctx?: RealDataContext): Promise<GeneratedItinerary> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000);
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: buildUserPrompt(input, ctx) },
          ],
          response_format: { type: "json_object" },
        }),
      });
      if (res.status === 429) throw new AIError("Rate limited by OpenRouter", "rate_limit");
      if (!res.ok) throw new AIError(`OpenRouter error ${res.status}`, "provider_error");
      const json: any = await res.json();
      const content = json?.choices?.[0]?.message?.content;
      if (!content) throw new AIError("Empty AI response", "invalid_json");
      try {
        return extractJson(content) as GeneratedItinerary;
      } catch {
        throw new AIError("AI returned invalid JSON", "invalid_json");
      }
    } catch (e: any) {
      if (e instanceof AIError) throw e;
      if (e?.name === "AbortError") throw new AIError("AI request timed out", "timeout");
      throw new AIError(e?.message ?? "Network error", "network");
    } finally {
      clearTimeout(timer);
    }
  }
}