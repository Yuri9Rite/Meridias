# Meridias — standalone project

TanStack Start (React 19 + TypeScript), Vite 8, Tailwind v4, Supabase (auth + database),
modular AI provider chain, real-world travel data services, Leaflet maps, jsPDF export.

This export is **not tied to Lovable**: standard Vite/TanStack config, Supabase OAuth, and
**Google Gemini via AI Studio (free tier)** for itinerary generation.

## Run

```bash
npm install
cp .env.example .env   # fill in values
npm run dev     # http://localhost:8080
npm run build   # production build
npm run preview
```

Production (Nitro output): `node .output/server/index.mjs` after `npm run build`.

## Structure

- `src/routes/` — file-based routes: `index.tsx` (landing), `auth.tsx`,
  `reset-password.tsx`, `_authenticated/` (dashboard, plan, trip.$tripId) with the
  auth gate in `_authenticated/route.tsx`
- `src/components/` — Header, Footer, Logo, ThemeToggle (dark mode), InteractiveMap,
  MapPlaceholder, AIGeneratingOverlay, `ui/` (shadcn)
- `src/services/ai/` — `AIService` provider chain + `GeminiProvider` (Google AI Studio),
  `OpenRouterProvider` (optional free models), `MockProvider`, `prompts.ts`, `types.ts`
- `src/services/` — `geocoding` (Nominatim), `hotels`/`restaurants` (Overpass),
  `attractions` (Wikipedia), `flights` (heuristic estimates), `weather` (Open-Meteo),
  `currency` (exchange rates), `pdf` (jsPDF builder), `cache/serverCache.ts` (TTL cache)
- `src/lib/` — `generate-trip.functions.ts` (server function: data orchestration,
  hashing/caching, daily generation limit), `itinerary.ts`, `types.ts`, auth helpers
- `src/integrations/supabase/` — generated clients, auth middleware, bearer attacher
- `supabase/migrations/` — full database schema (profiles, trips, api_cache, RLS, grants)
- `public/` — static assets; `src/styles.css` — theme tokens, dark mode, RTL support

## External services

### Supabase

Run `supabase/migrations/*.sql` against your project. Enable **Email** and **Google** auth.
Set redirect URLs to your site origin, `/auth`, and `/reset-password`.

### AI (zero-cost setup)

1. Create a **free** API key at [Google AI Studio](https://aistudio.google.com/apikey).
2. Set `GEMINI_API_KEY` in `.env` and keep `AI_PROVIDER=gemini`.
3. Optional fallback: [OpenRouter](https://openrouter.ai/) with `OPENROUTER_API_KEY` — the app
   defaults to `deepseek/deepseek-chat-v3.1:free` (no credits required for that model).
4. If no keys are set, the chain falls back to `MockProvider` (deterministic local data).

### Free/no-key APIs

Nominatim, Overpass, Wikipedia, Open-Meteo, open.er-api.com.
