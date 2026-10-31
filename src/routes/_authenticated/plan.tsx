import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Header } from "@/components/Header";
import { generateTrip } from "@/lib/generate-trip.functions";
import { AIGeneratingOverlay } from "@/components/AIGeneratingOverlay";
import type { Interest, TripInput, Transportation, Accommodation, ActivityLevel } from "@/lib/types";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Loader2, Sparkles, RotateCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () => ({ meta: [{ title: "Plan a trip — Meridias" }] }),
  component: PlanPage,
});

const INTERESTS: Interest[] = ["history","beaches","food","hiking","nightlife","museums","shopping","nature"];
const STEPS = ["Route","Dates & Budget","Interests","Style","Review"] as const;

function PlanPage() {
  const navigate = useNavigate();
  const generate = useServerFn(generateTrip);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState<TripInput>({
    departure_country: "",
    destinations: [],
    start_date: "",
    end_date: "",
    budget: 1500,
    travelers: 1,
    interests: [],
    transportation: "train",
    accommodation: "hotel",
    activity_level: "moderate",
  });

  const update = <K extends keyof TripInput>(k: K, v: TripInput[K]) => setInput((s) => ({ ...s, [k]: v }));
  const toggleInterest = (i: Interest) =>
    setInput((s) => ({ ...s, interests: s.interests.includes(i) ? s.interests.filter(x => x !== i) : [...s.interests, i] }));

  const canNext = (() => {
    if (step === 0) return input.departure_country.trim() && input.destinations.length > 0;
    if (step === 1) return input.start_date && input.end_date && input.budget > 0;
    if (step === 2) return input.interests.length > 0;
    return true;
  })();

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await generate({ data: input });
      toast.success(result.cached ? "Loaded from cache" : `Generated via ${result.provider}`);
      navigate({ to: "/trip/$tripId", params: { tripId: result.tripId } });
    } catch (e: any) {
      const msg = e?.message ?? "Failed to generate itinerary";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      {submitting && <AIGeneratingOverlay />}
      <section className="px-5 md:px-12 py-10 max-w-3xl mx-auto">
        <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">— Step {step + 1} of {STEPS.length}</p>
        <h1 className="text-3xl font-bold tracking-tighter mb-1">{STEPS[step]}</h1>

        {/* Progress */}
        <div className="flex gap-1 my-6">
          {STEPS.map((_, i) => (
            <div key={i} className={`h-1 flex-1 ${i <= step ? "bg-foreground" : "bg-border"}`} />
          ))}
        </div>

        <div className="border border-border p-6 space-y-6">
          {step === 0 && (
            <>
              <Field label="Departure country">
                <input value={input.departure_country} onChange={(e) => update("departure_country", e.target.value)}
                  placeholder="United States" className={inputCls} />
              </Field>
              <Field label="Destination country / cities" hint="Comma-separated (e.g. Japan, Tokyo, Kyoto)">
                <input value={input.destinations.join(", ")}
                  onChange={(e) => update("destinations", e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
                  placeholder="Japan, Tokyo, Kyoto" className={inputCls} />
              </Field>
            </>
          )}
          {step === 1 && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Start date">
                  <input type="date" value={input.start_date} onChange={(e) => update("start_date", e.target.value)} className={inputCls} />
                </Field>
                <Field label="End date">
                  <input type="date" value={input.end_date} onChange={(e) => update("end_date", e.target.value)} className={inputCls} />
                </Field>
              </div>
              <Field label={`Budget — $${input.budget.toLocaleString()}`}>
                <input type="range" min={200} max={20000} step={100} value={input.budget}
                  onChange={(e) => update("budget", Number(e.target.value))} className="w-full accent-foreground" />
              </Field>
              <Field label="Travelers">
                <input type="number" min={1} max={20} value={input.travelers}
                  onChange={(e) => update("travelers", Number(e.target.value))} className={inputCls} />
              </Field>
            </>
          )}
          {step === 2 && (
            <>
              <p className="text-xs text-muted-foreground">Select all that apply.</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {INTERESTS.map((i) => (
                  <button key={i} onClick={() => toggleInterest(i)}
                    className={`px-3 py-3 border text-sm capitalize transition-colors ${input.interests.includes(i) ? "bg-foreground text-background border-foreground" : "border-border hover:bg-muted"}`}>
                    {i}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <Field label="Transportation">
                <div className="grid grid-cols-4 gap-2">
                  {(["car","train","bus","plane"] as Transportation[]).map((t) => (
                    <button key={t} onClick={() => update("transportation", t)}
                      className={`py-2 border text-xs capitalize ${input.transportation === t ? "bg-foreground text-background border-foreground" : "border-border hover:bg-muted"}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Accommodation">
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(["hostel","hotel","boutique","resort","apartment"] as Accommodation[]).map((a) => (
                    <button key={a} onClick={() => update("accommodation", a)}
                      className={`py-2 border text-xs capitalize ${input.accommodation === a ? "bg-foreground text-background border-foreground" : "border-border hover:bg-muted"}`}>
                      {a}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Daily activity level">
                <div className="grid grid-cols-3 gap-2">
                  {(["relaxed","moderate","intense"] as ActivityLevel[]).map((a) => (
                    <button key={a} onClick={() => update("activity_level", a)}
                      className={`py-2 border text-xs capitalize ${input.activity_level === a ? "bg-foreground text-background border-foreground" : "border-border hover:bg-muted"}`}>
                      {a}
                    </button>
                  ))}
                </div>
              </Field>
            </>
          )}
          {step === 4 && (
            <div className="space-y-3 text-sm">
              <Row k="From" v={input.departure_country} />
              <Row k="To" v={input.destinations.join(", ")} />
              <Row k="Dates" v={`${input.start_date} → ${input.end_date}`} />
              <Row k="Budget" v={`$${input.budget.toLocaleString()} · ${input.travelers} traveler${input.travelers > 1 ? "s" : ""}`} />
              <Row k="Interests" v={input.interests.join(", ") || "—"} />
              <Row k="Style" v={`${input.transportation} · ${input.accommodation} · ${input.activity_level}`} />
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 border border-destructive/40 bg-destructive/5 p-4 text-sm flex items-start justify-between gap-3 animate-fade-in">
            <div>
              <p className="text-[10px] font-mono uppercase text-destructive mb-1">— Generation failed</p>
              <p className="text-foreground">{error}</p>
            </div>
            <button onClick={submit} className="text-xs font-mono border border-border px-3 py-2 flex items-center gap-2 hover:bg-muted">
              <RotateCw className="size-3" /> RETRY
            </button>
          </div>
        )}

        <div className="flex justify-between mt-6">
          <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}
            className="text-xs font-mono border border-border px-3 py-2 flex items-center gap-2 disabled:opacity-30">
            <ArrowLeft className="size-3" /> BACK
          </button>
          {step < STEPS.length - 1 ? (
            <button onClick={() => setStep((s) => s + 1)} disabled={!canNext}
              className="text-xs font-mono bg-foreground text-background px-4 py-2 flex items-center gap-2 disabled:opacity-30">
              NEXT <ArrowRight className="size-3" />
            </button>
          ) : (
            <button onClick={submit} disabled={submitting}
              className="text-xs font-mono bg-accent text-accent-foreground px-4 py-2 flex items-center gap-2 disabled:opacity-50">
              {submitting ? <Loader2 className="size-3 animate-spin" /> : <Sparkles className="size-3" />}
              GENERATE
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

const inputCls = "w-full border border-border bg-background py-2.5 px-3 text-sm focus:outline-none focus:border-foreground";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-[10px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border pb-2">
      <span className="text-[10px] font-mono uppercase text-muted-foreground">{k}</span>
      <span className="text-right">{v || "—"}</span>
    </div>
  );
}