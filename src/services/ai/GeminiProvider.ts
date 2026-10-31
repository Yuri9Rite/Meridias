import type { AIProvider } from "./AIProvider";
import { extractJson } from "./AIProvider";
import { AIError, type AIProviderName, type GeneratedItinerary, type TripInput } from "./types";
import { SYSTEM_PROMPT, buildUserPrompt, type RealDataContext } from "./prompts";

const DEFAULT_MODEL = "gemini-2.0-flash";
const OPENAI_COMPAT_BASE =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

// Server-side only. Uses Google AI Studio (free tier) — key never ships to the browser.
export class GeminiProvider implements AIProvider {
  readonly name: AIProviderName = "gemini";
  readonly model: string;

  constructor(
    private readonly apiKey: string,
    model = process.env.GEMINI_MODEL ?? DEFAULT_MODEL,
  ) {
    if (!apiKey) throw new AIError("Missing GEMINI_API_KEY", "missing_key");
    this.model = model;
  }

  async generate(input: TripInput, ctx?: RealDataContext): Promise<GeneratedItinerary> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000);
    try {
      const res = await fetch(OPENAI_COMPAT_BASE, {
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
      if (res.status === 429) throw new AIError("Rate limited by Gemini API", "rate_limit");
      if (res.status === 401 || res.status === 403)
        throw new AIError("Invalid GEMINI_API_KEY", "unauthorized");
      if (!res.ok) throw new AIError(`Gemini error ${res.status}`, "provider_error");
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
