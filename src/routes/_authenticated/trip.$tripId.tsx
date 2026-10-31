import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { InteractiveMap, type MapMarker, type MapRoute } from "@/components/InteractiveMap";
import { ArrowLeft, Download, Loader2, Pencil } from "lucide-react";
import type {
  GeneratedItinerary, Attraction, Restaurant, Hotel, PriceRange,
} from "@/lib/types";
import { toast } from "sonner";
import { useEffect, useMemo, useState } from "react";
import { downloadTripPdf } from "@/services/pdf/buildTripPdf";
import { getWeather, describeWeatherCode, type WeatherSummary } from "@/services/weather/openMeteo";
import { getRates, convert, formatMoney, supportedCurrencies, type FxRates } from "@/services/currency/exchange";

export const Route = createFileRoute("/_authenticated/trip/$tripId")({
  head: () => ({ meta: [{ title: "Trip — Meridias" }] }),
  component: TripPage,
});

function fmtRange(p?: PriceRange) {
  if (!p) return "—";
  return `${p.min.toLocaleString()}–${p.max.toLocaleString()} ${p.currency || "USD"}`;
}

function TripPage() {
  const { tripId } = Route.useParams();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");

  const { data: trip, isLoading, refetch } = useQuery({
    queryKey: ["trip", tripId],
    queryFn: async () => {
      const { data, error } = await supabase.from("trips").select("*").eq("id", tripId).single();
      if (error) throw error;
      return data;
    },
  });

  const itinerary = trip?.itinerary as unknown as GeneratedItinerary | null;

  // ---- map data ----
  const { markers, routes } = useMemo(() => {
    const ms: MapMarker[] = [];
    const push = (
      list: (Attraction | Restaurant | Hotel)[] | undefined,
      kind: MapMarker["kind"],
      sub: (x: any) => string,
    ) => {
      (list || []).forEach((x: any, i) => {
        if (x.coordinates && Number.isFinite(x.coordinates.lat)) {
          ms.push({
            id: `${kind}-${i}`,
            lat: x.coordinates.lat,
            lng: x.coordinates.lng,
            kind,
            title: x.name,
            subtitle: sub(x),
            body: x.note || x.why || x.cuisine,
          });
        }
      });
    };
    if (itinerary) {
      push(itinerary.hotels, "hotel", (h: Hotel) => `${h.city} · ${h.tier ?? h.type}`);
      push(itinerary.attractions, "attraction", (a: Attraction) => `${a.city} · attraction`);
      push(itinerary.restaurants, "restaurant", (r: Restaurant) => `${r.city} · ${r.cuisine}`);
      (itinerary.city_nodes || []).forEach((c, i) => {
        if (c.coordinates) ms.push({
          id: `city-${i}`, lat: c.coordinates.lat, lng: c.coordinates.lng,
          kind: "city", title: c.name, subtitle: c.country,
        });
      });
    }
    const cityRoute: MapRoute | null = (() => {
      const pts = (itinerary?.city_nodes || [])
        .filter((c) => c.coordinates)
        .map((c) => [c.coordinates!.lat, c.coordinates!.lng] as [number, number]);
      return pts.length >= 2 ? { points: pts, dashed: true } : null;
    })();
    return { markers: ms, routes: cityRoute ? [cityRoute] : [] };
  }, [itinerary]);

  // ---- weather ----
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  useEffect(() => {
    if (!itinerary || !trip) return;
    const first = itinerary.city_nodes?.find((c) => c.coordinates)?.coordinates
      ?? itinerary.hotels?.find((h) => h.coordinates)?.coordinates;
    if (!first || !trip.start_date || !trip.end_date) return;
    const ctrl = new AbortController();
    getWeather(first.lat, first.lng, trip.start_date, trip.end_date, ctrl.signal).then(setWeather);
    return () => ctrl.abort();
  }, [itinerary, trip]);

  // ---- currency ----
  const [displayCcy, setDisplayCcy] = useState("USD");
  const [rates, setRates] = useState<FxRates | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    getRates("USD", ctrl.signal).then(setRates);
    return () => ctrl.abort();
  }, []);
  const conv = (usd: number) => {
    if (!rates || displayCcy === "USD") return usd;
    return convert(usd, "USD", displayCcy, rates) ?? usd;
  };

  const saveTitle = async () => {
    const { error } = await supabase.from("trips").update({ title }).eq("id", tripId);
    if (error) return toast.error(error.message);
    setEditing(false);
    toast.success("Saved");
    refetch();
  };

  const exportPdf = () => {
    if (!trip || !itinerary) return;
    try {
      downloadTripPdf({ title: trip.title, itinerary, meta: { generatedAt: new Date() } });
    } catch (e: any) {
      toast.error(e?.message ?? "PDF export failed");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-dvh grid place-items-center" role="status" aria-live="polite">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span className="sr-only">Loading trip…</span>
      </div>
    );
  }
  if (!trip || !itinerary) {
    return (
      <div className="min-h-dvh bg-background text-foreground flex flex-col">
        <Header />
        <div className="flex-1 grid place-items-center px-5">
          <div className="max-w-sm text-center">
            <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">— 404</p>
            <h1 className="text-2xl font-bold tracking-tighter mb-2">Trip not found</h1>
            <p className="text-sm text-muted-foreground mb-6">
              This trip may have been deleted or you don't have access to it.
            </p>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 bg-foreground text-background px-4 py-2 text-sm font-medium"
            >
              <ArrowLeft className="size-3" aria-hidden /> Back to trips
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const cur = itinerary.budget?.currency || "USD";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <section className="px-5 md:px-12 py-10 max-w-5xl mx-auto">
        <Link to="/dashboard" className="text-[10px] font-mono flex items-center gap-1 text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="size-3" /> BACK TO TRIPS
        </Link>

        <div className="flex items-start justify-between mb-2 gap-4">
          {editing ? (
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => { if (e.key === "Enter") saveTitle(); if (e.key === "Escape") setEditing(false); }}
              aria-label="Trip title"
              autoFocus
              className="text-3xl md:text-4xl font-bold tracking-tighter bg-transparent border-b border-border focus:outline-none flex-1 min-w-0"
            />
          ) : (
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <h1 className="text-3xl md:text-4xl font-bold tracking-tighter truncate">{trip.title}</h1>
              <button
                type="button"
                onClick={() => { setEditing(true); setTitle(trip.title); }}
                aria-label="Rename trip"
                className="shrink-0 p-1.5 border border-transparent hover:border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <Pencil className="size-3.5" aria-hidden />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <select value={displayCcy} onChange={(e) => setDisplayCcy(e.target.value)}
              className="text-xs font-mono border border-border px-2 py-2 bg-background">
              {supportedCurrencies().map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button onClick={exportPdf} className="text-xs font-mono border border-border px-3 py-2 flex items-center gap-2 hover:bg-muted">
              <Download className="size-3" /> PDF
            </button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-8">{itinerary.summary}</p>

        <div className="grid md:grid-cols-[1fr_1fr] gap-6 mb-12">
          <InteractiveMap markers={markers} routes={routes} height={360} />
          <div className="border border-border p-5">
            <p className="text-[10px] font-mono uppercase text-muted-foreground mb-3">— Budget</p>
            <div className="space-y-2">
              {Object.entries(itinerary.budget).map(([k, v]) => {
                if (typeof v !== "number") return null;
                const isTotal = k === "total" || k === "min_total" || k === "comfortable_total";
                return (
                  <div key={k} className="flex justify-between text-sm border-b border-border pb-1.5">
                    <span className="capitalize text-muted-foreground">{k.replace(/_/g, " ")}</span>
                    <span className={`font-mono ${k === "total" ? "font-bold text-foreground" : ""}`}>
                      {formatMoney(conv(v), displayCcy)}
                      {isTotal && displayCcy !== cur && (
                        <span className="text-[10px] text-muted-foreground ml-1">({v.toLocaleString()} {cur})</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
            {itinerary.local_currency && itinerary.local_currency !== displayCcy && (
              <p className="text-[10px] font-mono uppercase text-muted-foreground mt-3">
                Local currency · {itinerary.local_currency}
              </p>
            )}
          </div>
        </div>

        {weather && (
          <div className="border border-border p-5 mb-12">
            <p className="text-[10px] font-mono uppercase text-muted-foreground mb-3">— Weather forecast · {weather.start_date} → {weather.end_date}</p>
            <div className="grid sm:grid-cols-4 gap-4 text-sm mb-4">
              <Stat k="Low" v={`${Math.round(weather.temp_min_c)}°C`} />
              <Stat k="High" v={`${Math.round(weather.temp_max_c)}°C`} />
              <Stat k="Rain days" v={String(weather.rain_days)} />
              <Stat k="Precip" v={`${Math.round(weather.precipitation_mm)} mm`} />
            </div>
            <div className="flex flex-wrap gap-2">
              {weather.days.slice(0, 10).map((d) => (
                <div key={d.date} className="border border-border px-2 py-1 text-[10px] font-mono">
                  <div className="text-muted-foreground">{d.date.slice(5)}</div>
                  <div>{Math.round(d.tmin)}/{Math.round(d.tmax)}°</div>
                  <div className="text-muted-foreground">{describeWeatherCode(d.weather_code)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <Section title="Day by day">
          <div className="relative flex flex-col gap-8">
            <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />
            {itinerary.days.map((d) => (
              <div key={d.day} className="relative pl-8">
                <div className="absolute left-0 top-1.5 size-[23px] bg-background border border-foreground rounded-full grid place-items-center">
                  <span className="text-[10px] font-bold">{String(d.day).padStart(2, "0")}</span>
                </div>
                <p className="text-[10px] font-mono text-muted-foreground">
                  {d.date} · {d.city}
                  {d.walking_distance_km ? ` · ${d.walking_distance_km} km walking` : ""}
                  {d.travel_time_minutes ? ` · ${d.travel_time_minutes} min transit` : ""}
                </p>
                <h3 className="font-bold mb-3">{d.title}</h3>
                <ul className="space-y-2">
                  {d.activities.map((a, i) => (
                    <li key={i} className="flex gap-3 text-sm border-l border-border pl-3">
                      <span className="font-mono text-xs text-muted-foreground w-12 shrink-0">{a.time}</span>
                      <div>
                        <p className="font-medium">{a.title}</p>
                        <p className="text-xs text-muted-foreground">{a.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        {(itinerary.flights?.length || itinerary.transport_legs?.length) && (
          <Section title="Transportation">
            <div className="space-y-2">
              {(itinerary.flights || []).map((f, i) => (
                <div key={`f-${i}`} className="border border-border p-3 text-sm">
                  <p className="font-medium">✈ {f.origin} → {f.destination}</p>
                  <p className="text-xs text-muted-foreground">
                    {fmtRange(f.round_trip_price)} · {f.stops ?? "—"} stops · {f.duration_hours ?? "—"}h
                    {f.round_trip_price?.confidence ? ` · confidence: ${f.round_trip_price.confidence}` : ""}
                  </p>
                  {f.note && <p className="text-xs text-muted-foreground mt-1">{f.note}</p>}
                </div>
              ))}
              {(itinerary.transport_legs || []).map((t, i) => (
                <div key={`t-${i}`} className="border border-border p-3 text-sm">
                  <p className="font-medium">{t.from} → {t.to} · <span className="font-mono text-xs uppercase">{t.mode}</span></p>
                  <p className="text-xs text-muted-foreground">
                    {t.duration_minutes ? `${t.duration_minutes} min` : "—"}
                    {t.price ? ` · ${fmtRange(t.price)}` : ""}
                  </p>
                  {t.reason && <p className="text-xs text-muted-foreground mt-1">{t.reason}</p>}
                </div>
              ))}
            </div>
          </Section>
        )}

        <div className="grid md:grid-cols-2 gap-6 mt-12">
          <List title="Recommended cities" items={itinerary.cities} />
          <List title="Travel tips" items={itinerary.travel_tips} />
          <List title="Packing checklist" items={itinerary.packing_checklist} />
          <List title="Transportation notes" items={itinerary.transportation_suggestions} />
          {itinerary.safety_advice?.length ? <List title="Safety" items={itinerary.safety_advice} /> : null}
          {itinerary.weather_expectations?.length ? <List title="Climate expectations" items={itinerary.weather_expectations} /> : null}
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-12">
          <Cards title="Attractions" items={itinerary.attractions.map(a => ({
            title: a.name, sub: `${a.city}${a.category ? " · " + a.category : ""}`,
            body: `${a.note}${a.ticket_price ? ` · ${fmtRange(a.ticket_price)}` : ""}${a.visit_duration_minutes ? ` · ~${a.visit_duration_minutes}m` : ""}`,
          }))} />
          <Cards title="Restaurants" items={itinerary.restaurants.map(a => ({
            title: a.name, sub: `${a.city} · ${a.cuisine}`,
            body: `${a.why ?? ""}${a.average_meal_price ? ` · ${fmtRange(a.average_meal_price)}` : ""}`,
          }))} />
          <Cards title="Hotels" items={itinerary.hotels.map(a => ({
            title: a.name, sub: `${a.city}${a.area ? " · " + a.area : ""} · ${a.tier ?? a.type}`,
            body: `${a.why ?? ""}${a.nightly_price ? ` · ${fmtRange(a.nightly_price)}/night` : ""}`,
          }))} />
        </div>
      </section>

      <Footer />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <p className="text-[10px] font-mono uppercase text-muted-foreground mb-4">— {title}</p>
      {children}
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="border border-border p-3">
      <p className="text-[10px] font-mono uppercase text-muted-foreground">{k}</p>
      <p className="text-lg font-bold tracking-tight">{v}</p>
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="border border-border p-5">
      <p className="text-[10px] font-mono uppercase text-muted-foreground mb-3">— {title}</p>
      <ul className="space-y-1.5 text-sm">
        {items.map((it, i) => <li key={i} className="flex gap-2"><span className="text-accent">→</span>{it}</li>)}
      </ul>
    </div>
  );
}

function Cards({ title, items }: { title: string; items: { title: string; sub: string; body: string }[] }) {
  return (
    <div>
      <p className="text-[10px] font-mono uppercase text-muted-foreground mb-3">— {title}</p>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="border border-border p-3">
            <p className="font-medium text-sm">{it.title}</p>
            <p className="text-[10px] font-mono uppercase text-muted-foreground">{it.sub}</p>
            <p className="text-xs text-muted-foreground mt-1">{it.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}