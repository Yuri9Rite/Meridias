import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  kind: "hotel" | "restaurant" | "attraction" | "airport" | "city" | "transit";
  title: string;
  subtitle?: string;
  body?: string;
}
export interface MapRoute {
  points: [number, number][];
  dashed?: boolean;
}

const KIND_COLOR: Record<MapMarker["kind"], string> = {
  hotel: "#0f172a",
  restaurant: "#e83d1d",
  attraction: "#1d4ed8",
  airport: "#7c3aed",
  city: "#0f172a",
  transit: "#475569",
};

function pinIcon(color: string, label: string) {
  const html = `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:${color};color:white;font-family:ui-monospace,monospace;font-size:11px;font-weight:700;box-shadow:0 1px 4px rgba(0,0,0,0.4);border:2px solid white">${label}</div>`;
  return L.divIcon({ html, className: "meridias-pin", iconSize: [26, 26], iconAnchor: [13, 13] });
}

const KIND_LABEL: Record<MapMarker["kind"], string> = {
  hotel: "H", restaurant: "R", attraction: "A", airport: "✈", city: "C", transit: "T",
};

export function InteractiveMap({
  markers, routes = [], height = 360,
}: { markers: MapMarker[]; routes?: MapRoute[]; height?: number | string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const valid = markers.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng));
    const map = L.map(ref.current, { scrollWheelZoom: false, attributionControl: true });
    mapRef.current = map;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    valid.forEach((m) => {
      const marker = L.marker([m.lat, m.lng], { icon: pinIcon(KIND_COLOR[m.kind], KIND_LABEL[m.kind]) }).addTo(layer);
      const safe = (s?: string) => (s ? String(s).replace(/[<>]/g, "") : "");
      marker.bindPopup(
        `<div style="font-family:Inter,system-ui;font-size:13px;min-width:180px">
           <div style="font-weight:700">${safe(m.title)}</div>
           ${m.subtitle ? `<div style="font-size:10px;text-transform:uppercase;letter-spacing:.04em;color:#64748b;margin-top:2px">${safe(m.subtitle)}</div>` : ""}
           ${m.body ? `<div style="font-size:12px;color:#334155;margin-top:6px">${safe(m.body)}</div>` : ""}
         </div>`,
      );
    });

    routes.forEach((r) => {
      L.polyline(r.points as any, {
        color: "#0f172a", weight: 2.5, opacity: 0.7,
        dashArray: r.dashed === false ? undefined : "6 6",
      }).addTo(layer);
    });

    if (valid.length > 0) {
      const bounds = L.latLngBounds(valid.map((m) => [m.lat, m.lng] as [number, number]));
      map.fitBounds(bounds.pad(0.2), { maxZoom: 12 });
    } else {
      map.setView([20, 0], 2);
    }

    // Resize observer in case container size changes
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(ref.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(markers), JSON.stringify(routes)]);

  return (
    <div className="relative w-full border border-border overflow-hidden" style={{ height }}>
      <div ref={ref} className="absolute inset-0" />
      <span className="absolute bottom-2 right-2 z-[400] text-[10px] font-mono text-muted-foreground bg-background/80 px-1.5 py-0.5">ROUTE MAP</span>
    </div>
  );
}