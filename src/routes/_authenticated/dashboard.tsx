import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Copy, Edit, Heart, Plus, Trash2, MapPin } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Meridias" }] }),
  component: Dashboard,
});

function Dashboard() {
  const qc = useQueryClient();

  const { data: trips = [], isLoading } = useQuery({
    queryKey: ["trips"],
    queryFn: async () => {
      const { data, error } = await supabase.from("trips").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const remove = async (id: string) => {
    if (!confirm("Delete this trip?")) return;
    const { error } = await supabase.from("trips").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Trip deleted");
    qc.invalidateQueries({ queryKey: ["trips"] });
  };

  const duplicate = async (id: string) => {
    const trip = trips.find((t) => t.id === id);
    if (!trip) return;
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = trip;
    const { error } = await supabase.from("trips").insert({ ...rest, title: `${trip.title} (copy)` });
    if (error) return toast.error(error.message);
    toast.success("Trip duplicated");
    qc.invalidateQueries({ queryKey: ["trips"] });
  };

  const toggleFav = async (id: string, current: boolean | null) => {
    const { error } = await supabase.from("trips").update({ is_favorite: !current }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["trips"] });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <section className="px-5 md:px-12 py-12 max-w-5xl mx-auto">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">— Dashboard</p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">Your trips.</h1>
          </div>
          <Link to="/plan" className="text-xs font-mono bg-foreground text-background px-3 py-2 flex items-center gap-2">
            <Plus className="size-3" /> NEW TRIP
          </Link>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : trips.length === 0 ? (
          <div className="border border-dashed border-border p-12 text-center">
            <p className="text-sm text-muted-foreground mb-4">No trips yet.</p>
            <Link to="/plan" className="inline-flex items-center gap-2 bg-foreground text-background px-4 py-2 text-sm font-medium">
              <Plus className="size-4" /> Plan your first trip
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {trips.map((t) => (
              <div key={t.id} className="border border-border p-5 hover:bg-muted/40 transition-colors group">
                <div className="flex items-start justify-between mb-3">
                  <Link to="/trip/$tripId" params={{ tripId: t.id }} className="font-bold tracking-tight hover:text-accent">
                    {t.title}
                  </Link>
                  <button onClick={() => toggleFav(t.id, t.is_favorite)} aria-label="Favorite">
                    <Heart className={`size-4 ${t.is_favorite ? "fill-accent text-accent" : "text-muted-foreground"}`} />
                  </button>
                </div>
                <div className="text-[11px] font-mono text-muted-foreground space-y-1 mb-4">
                  <p className="flex items-center gap-1"><MapPin className="size-3" /> {(t.destinations ?? []).join(", ") || "—"}</p>
                  <p>{t.start_date} → {t.end_date}</p>
                  <p>${t.budget ?? 0} · {t.travelers} traveler{(t.travelers ?? 1) > 1 ? "s" : ""}</p>
                </div>
                <div className="flex gap-2 pt-3 border-t border-border">
                  <Link to="/trip/$tripId" params={{ tripId: t.id }} className="text-[10px] font-mono px-2 py-1 border border-border hover:bg-muted flex items-center gap-1">
                    <Edit className="size-3" /> OPEN
                  </Link>
                  <button onClick={() => duplicate(t.id)} className="text-[10px] font-mono px-2 py-1 border border-border hover:bg-muted flex items-center gap-1">
                    <Copy className="size-3" /> COPY
                  </button>
                  <button onClick={() => remove(t.id)} className="text-[10px] font-mono px-2 py-1 border border-border hover:bg-destructive hover:text-destructive-foreground flex items-center gap-1 ml-auto">
                    <Trash2 className="size-3" /> DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}