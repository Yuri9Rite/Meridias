import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MapPlaceholder } from "@/components/MapPlaceholder";
import {
  ArrowRight, Check, MapPin, Sparkles, Wallet, Cloud, Languages,
  FileDown, Database, Route as RouteIcon, Bot, Star, CloudSun,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Meridias — Your trip, precision mapped" },
      { name: "description", content: "AI-generated travel itineraries built on real-world map data. Plan smarter trips by budget, dates, and interests." },
      { property: "og:title", content: "Meridias — AI-powered travel itineraries" },
      { property: "og:description", content: "Hyper-personalized travel itineraries built on real-world map data." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/10 selection:text-accent">
      <Header />

      {/* HERO */}
      <section className="px-5 pt-12 pb-16 border-b border-border relative overflow-hidden md:px-12 md:pt-20 md:pb-24">
        <div className="absolute inset-0 map-grid pointer-events-none" />
        <div className="relative z-10 max-w-6xl mx-auto grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-14 items-center">
          <div>
            <div className="font-mono text-[10px] mb-4 text-muted-foreground flex items-center gap-2 animate-reveal">
              <span className="text-accent">●</span> AI TRAVEL PLANNER · v1.0
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tighter leading-[0.95] mb-5 animate-reveal">
              Plan any trip<br/>in one minute.
            </h1>
            <p className="text-muted-foreground max-w-md text-sm md:text-base leading-relaxed mb-8 animate-reveal">
              Meridias builds day-by-day itineraries with real maps, weather, hotels, and budgets — tailored to your dates and interests.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 animate-reveal max-w-md">
              <Link to="/plan" className="flex-1 bg-foreground text-background py-3.5 px-6 font-medium flex items-center justify-center gap-2 group transition-all active:scale-95 text-sm">
                START PLANNING
                <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a href="#example" className="flex-1 border border-border py-3.5 px-6 font-medium text-sm hover:bg-muted transition-colors text-center">
                SEE EXAMPLE
              </a>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[10px] font-mono uppercase text-muted-foreground">
              <span className="flex items-center gap-1.5"><Check className="size-3 text-accent" /> No credit card</span>
              <span className="flex items-center gap-1.5"><Check className="size-3 text-accent" /> Real map data</span>
              <span className="flex items-center gap-1.5"><Check className="size-3 text-accent" /> PDF export</span>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="px-5 py-16 md:px-12 md:py-20 max-w-5xl mx-auto">
        <div className="mb-10">
          <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">— How it works</p>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Three steps to a full itinerary.</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { n: "01", t: "Tell us your trip", d: "Dates, destinations, budget, interests, and pace." },
            { n: "02", t: "AI analyzes the world", d: "Weather, transport, hotels, restaurants, and attractions." },
            { n: "03", t: "Get your plan", d: "Day-by-day schedule with maps, budget, and PDF export." },
          ].map((s) => (
            <div key={s.n} className="border border-border p-6 hover:bg-muted/40 transition-colors">
              <div className="text-[10px] font-mono text-accent mb-3">STEP {s.n}</div>
              <h3 className="font-bold text-base mb-2">{s.t}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* EXAMPLE ITINERARY */}
      <section id="example" className="bg-muted/40 px-5 py-16 md:px-12 md:py-24 border-y border-border">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
            <div>
              <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">— Sample output</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Oslo → Japan · 10 days</h2>
              <p className="text-xs font-mono text-muted-foreground mt-2">GENERATED IN 42s · REAL DATA · 3 CITIES</p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-bold tracking-tight">$3,480</span>
              <p className="text-[10px] font-mono text-muted-foreground">EST. BUDGET / PERSON</p>
            </div>
          </div>
          <ExampleItinerary />
        </div>
      </section>

      {/* FEATURE HIGHLIGHTS */}
      <section id="features" className="px-5 py-16 md:px-12 md:py-20 max-w-5xl mx-auto">
        <div className="mb-10">
          <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">— What you get</p>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Built on real travel data.</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Bot, t: "AI Planning", d: "Reasoning models tailored to your trip." },
            { icon: Database, t: "Real Data", d: "OpenStreetMap, Wikipedia, live weather." },
            { icon: MapPin, t: "Interactive Maps", d: "Routes and pins for every day." },
            { icon: CloudSun, t: "Weather Forecast", d: "10-day outlook per destination." },
            { icon: Wallet, t: "Budget Breakdown", d: "Min, average, and comfortable totals." },
            { icon: FileDown, t: "PDF Export", d: "Multi-page, print-ready itineraries." },
            { icon: Languages, t: "Multi-language", d: "13 languages including RTL support." },
            { icon: Cloud, t: "Cloud Sync", d: "Saved securely. Access anywhere." },
          ].map((f) => (
            <div key={f.t} className="border border-border p-4 space-y-3 hover:bg-muted/40 transition-colors">
              <f.icon className="size-4" />
              <h3 className="font-bold text-sm">{f.t}</h3>
              <p className="text-[11px] text-muted-foreground leading-normal">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="px-5 py-16 md:px-12 md:py-20 max-w-5xl mx-auto border-t border-border">
        <p className="text-[10px] font-mono uppercase text-muted-foreground mb-8">— Testimonials</p>
        <div className="grid md:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border border-dashed border-border p-6 text-center">
              <div className="flex justify-center gap-0.5 mb-4 opacity-30">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} className="size-3" />
                ))}
              </div>
              <p className="text-xs text-muted-foreground italic">Traveler testimonials coming soon.</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="px-5 py-16 md:px-12 md:py-24 bg-foreground text-background">
        <div className="max-w-5xl mx-auto">
          <p className="text-[10px] font-mono uppercase text-background/60 mb-2">— Pricing</p>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tighter mb-10">Simple pricing.</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <PriceCard tier="Free" name="Wanderer" price="$0" cta="GET STARTED" items={["Unlimited itineraries","AI planning","Real map & weather data","PDF export","Cloud storage"]} />
            <PriceCard tier="Coming Soon" name="Explorer Pro" price="—" cta="COMING SOON" disabled items={["Everything in Free","Premium AI model","Offline map sync","Smart booking assistant","Priority support"]} />
          </div>
          <p className="mt-6 text-[10px] font-mono uppercase text-background/60">Pro is not yet available for purchase.</p>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function PriceCard({ tier, name, price, cta, items, highlighted, disabled }: { tier: string; name: string; price: string; cta: string; items: string[]; highlighted?: boolean; disabled?: boolean }) {
  return (
    <div className={`p-6 ${highlighted ? "bg-background text-foreground" : "border border-background/20"} ${disabled ? "opacity-70" : ""}`}>
      <div className="flex justify-between items-start mb-4">
        <span className={`text-xs font-mono uppercase ${highlighted ? "text-accent" : "opacity-60"}`}>{tier}</span>
        <span className="text-2xl font-bold tracking-tight">{price}</span>
      </div>
      <h3 className="text-lg font-bold mb-6 italic">{name}</h3>
      <ul className="text-xs space-y-2 mb-6">
        {items.map((i) => (
          <li key={i} className="flex gap-2 items-center"><Check className="size-3 text-accent" /> {i}</li>
        ))}
      </ul>
      {disabled ? (
        <span className="block text-center w-full py-3 text-xs font-bold border border-background/30 text-background/50 cursor-not-allowed">{cta}</span>
      ) : (
        <Link to="/plan" className={`block text-center w-full py-3 text-xs font-bold ${highlighted ? "bg-accent text-accent-foreground" : "border border-background hover:bg-background hover:text-foreground transition-colors"}`}>{cta}</Link>
      )}
    </div>
  );
}

function HeroPreview() {
  return (
    <div className="relative animate-reveal">
      <div className="absolute -inset-4 bg-gradient-to-br from-accent/5 to-transparent blur-2xl pointer-events-none" />
      <div className="relative border border-border bg-background shadow-2xl">
        {/* window chrome */}
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-muted-foreground/30" />
            <span className="size-2 rounded-full bg-muted-foreground/30" />
            <span className="size-2 rounded-full bg-muted-foreground/30" />
          </div>
          <span className="text-[9px] font-mono text-muted-foreground">meridias.app/trip</span>
          <span className="text-[9px] font-mono text-accent">● LIVE</span>
        </div>
        {/* preview body */}
        <div className="p-4 space-y-3">
          <div className="flex justify-between items-end">
            <div>
              <div className="text-[9px] font-mono text-muted-foreground">TRIP · 10 DAYS</div>
              <div className="text-lg font-bold tracking-tighter leading-tight">Oslo → Tokyo</div>
            </div>
            <div className="text-right">
              <div className="text-base font-bold">$3,480</div>
              <div className="text-[9px] font-mono text-muted-foreground">/ PERSON</div>
            </div>
          </div>
          <MapPlaceholder label="TOKYO · KYOTO · OSAKA" height="aspect-[16/8]" />
          <div className="grid grid-cols-3 gap-2 text-[10px]">
            {[
              { l: "WEATHER", v: "18° ☀" },
              { l: "HOTELS", v: "12 picks" },
              { l: "DAYS", v: "10 planned" },
            ].map((s) => (
              <div key={s.l} className="border border-border p-2">
                <div className="font-mono text-[9px] text-muted-foreground">{s.l}</div>
                <div className="font-bold mt-0.5">{s.v}</div>
              </div>
            ))}
          </div>
          <div className="border border-border">
            {[
              { d: "D1", t: "Arrive Tokyo · Shibuya walk" },
              { d: "D3", t: "Shinkansen → Kyoto" },
              { d: "D7", t: "Osaka food crawl" },
            ].map((r) => (
              <div key={r.d} className="flex items-center gap-3 px-3 py-1.5 border-b border-border last:border-b-0 text-[11px]">
                <span className="font-mono text-[9px] text-accent">{r.d}</span>
                <span className="truncate">{r.t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ExampleItinerary() {
  const days = [
    { n: "01", city: "Tokyo", t: "Arrival & Shibuya", d: "Check-in Shinjuku · night walk at Shibuya Crossing." },
    { n: "03", city: "Tokyo", t: "TeamLab & Odaiba", d: "Digital art museum, bay walk at sunset." },
    { n: "05", city: "Kyoto", t: "Shinkansen → Kyoto", d: "2h15m ride. Fushimi Inari at dusk." },
    { n: "08", city: "Osaka", t: "Street food crawl", d: "Dotonbori & Kuromon market with a local guide." },
  ];
  const budget = [
    { l: "Flights", v: 980 },
    { l: "Hotels", v: 1240 },
    { l: "Food", v: 520 },
    { l: "Transit", v: 320 },
    { l: "Activities", v: 420 },
  ];
  const max = Math.max(...budget.map((b) => b.v));
  return (
    <div className="grid lg:grid-cols-[1.1fr_1fr] gap-6">
      {/* left column */}
      <div className="space-y-4">
        <MapPlaceholder label="OSLO · TOKYO · KYOTO · OSAKA" height="aspect-[16/9]" />
        <div className="border border-border bg-background p-4">
          <div className="text-[10px] font-mono uppercase text-muted-foreground mb-3">Timeline</div>
          <div className="relative flex flex-col gap-4">
            <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />
            {days.map((day, i) => (
              <div key={day.n} className="relative pl-8">
                <div className={`absolute left-0 top-1 size-[23px] bg-background ${i === 0 ? "border-foreground" : "border-border"} border rounded-full flex items-center justify-center`}>
                  <span className={`text-[10px] font-bold ${i === 0 ? "" : "text-muted-foreground"}`}>{day.n}</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <h3 className="font-bold text-sm">{day.t}</h3>
                  <span className="text-[10px] font-mono uppercase text-muted-foreground">{day.city}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-snug mt-0.5">{day.d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* right column */}
      <div className="space-y-4">
        {/* weather strip */}
        <div className="border border-border bg-background p-4">
          <div className="text-[10px] font-mono uppercase text-muted-foreground mb-3">Weather · next 5 days</div>
          <div className="grid grid-cols-5 gap-2">
            {[
              { d: "MON", t: "17°", i: "☀" },
              { d: "TUE", t: "19°", i: "☀" },
              { d: "WED", t: "16°", i: "⛅" },
              { d: "THU", t: "14°", i: "🌧" },
              { d: "FRI", t: "18°", i: "☀" },
            ].map((w) => (
              <div key={w.d} className="text-center border border-border py-2">
                <div className="font-mono text-[9px] text-muted-foreground">{w.d}</div>
                <div className="text-base">{w.i}</div>
                <div className="text-[11px] font-bold">{w.t}</div>
              </div>
            ))}
          </div>
        </div>

        {/* budget breakdown */}
        <div className="border border-border bg-background p-4">
          <div className="text-[10px] font-mono uppercase text-muted-foreground mb-3">Budget breakdown</div>
          <div className="space-y-2">
            {budget.map((b) => (
              <div key={b.l} className="grid grid-cols-[80px_1fr_50px] items-center gap-3 text-[11px]">
                <span className="font-mono uppercase text-muted-foreground">{b.l}</span>
                <div className="h-1.5 bg-muted overflow-hidden">
                  <div className="h-full bg-foreground" style={{ width: `${(b.v / max) * 100}%` }} />
                </div>
                <span className="text-right font-bold tabular-nums">${b.v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* hotels + restaurants + packing */}
        <div className="grid grid-cols-2 gap-4">
          <div className="border border-border bg-background p-4">
            <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2">Hotels</div>
            <ul className="text-[11px] space-y-1.5">
              <li className="flex justify-between gap-2"><span className="truncate">Park Hyatt Tokyo</span><span className="text-muted-foreground shrink-0">$320</span></li>
              <li className="flex justify-between gap-2"><span className="truncate">Hoshinoya Kyoto</span><span className="text-muted-foreground shrink-0">$410</span></li>
              <li className="flex justify-between gap-2"><span className="truncate">Zentis Osaka</span><span className="text-muted-foreground shrink-0">$180</span></li>
            </ul>
          </div>
          <div className="border border-border bg-background p-4">
            <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2">Restaurants</div>
            <ul className="text-[11px] space-y-1.5">
              <li className="flex justify-between gap-2"><span className="truncate">Sushi Saito</span><span className="text-muted-foreground shrink-0">¥¥¥</span></li>
              <li className="flex justify-between gap-2"><span className="truncate">Kikunoi</span><span className="text-muted-foreground shrink-0">¥¥¥</span></li>
              <li className="flex justify-between gap-2"><span className="truncate">Ichiran Ramen</span><span className="text-muted-foreground shrink-0">¥</span></li>
            </ul>
          </div>
        </div>

        <div className="border border-border bg-background p-4">
          <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2">Packing checklist</div>
          <div className="flex flex-wrap gap-1.5">
            {["Passport","JR Pass","Adapter","Light jacket","Umbrella","Cash ¥","Comfy shoes"].map((p) => (
              <span key={p} className="text-[10px] font-mono border border-border px-2 py-1">{p}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
