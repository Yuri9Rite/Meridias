import { jsPDF } from "jspdf";
import type { GeneratedItinerary, PriceRange } from "@/lib/types";

// Sanitize to WinAnsi-safe characters for jsPDF's default Helvetica.
// Replaces common Unicode punctuation/dashes/quotes; drops other non-Latin glyphs.
function ascii(s: string | number | undefined | null): string {
  if (s == null) return "";
  return String(s)
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "*")
    .replace(/[^\x00-\xFF]/g, "?"); // unrepresentable -> '?'
}

function formatRange(p?: PriceRange): string {
  if (!p) return "—";
  const c = p.currency || "USD";
  return `${p.min.toLocaleString()}-${p.max.toLocaleString()} ${c}`;
}

export interface PdfOptions {
  title: string;
  itinerary: GeneratedItinerary;
  meta?: { generatedAt?: Date; userLabel?: string };
}

export function buildTripPdf(opts: PdfOptions): jsPDF {
  const { title, itinerary } = opts;
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentW = pageW - margin * 2;

  // --- cover page ---
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, pageH, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("MERIDIAS / TRAVEL GUIDE", margin, margin);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(36);
  const titleLines = doc.splitTextToSize(ascii(title), contentW);
  doc.text(titleLines, margin, pageH * 0.45);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  const summary = doc.splitTextToSize(ascii(itinerary.summary || ""), contentW);
  doc.text(summary, margin, pageH * 0.55);
  doc.setFontSize(9);
  const stamp = (opts.meta?.generatedAt ?? new Date()).toLocaleString();
  doc.text(`Generated ${ascii(stamp)}`, margin, pageH - margin);

  // page helpers
  let cursorY = margin;
  const newPage = () => { doc.addPage(); cursorY = margin; doc.setTextColor(15, 23, 42); };
  const ensure = (h: number) => { if (cursorY + h > pageH - margin - 24) newPage(); };
  const heading = (label: string, sub?: string) => {
    ensure(48);
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(120);
    doc.text("- " + ascii(label).toUpperCase(), margin, cursorY);
    cursorY += 12;
    if (sub) {
      doc.setFontSize(18).setTextColor(15, 23, 42).setFont("helvetica", "bold");
      const lines = doc.splitTextToSize(ascii(sub), contentW);
      doc.text(lines, margin, cursorY);
      cursorY += lines.length * 22;
    }
    cursorY += 8;
  };
  const para = (text: string, size = 11, color: [number, number, number] = [40, 40, 40]) => {
    doc.setFont("helvetica", "normal").setFontSize(size).setTextColor(...color);
    const lines = doc.splitTextToSize(ascii(text), contentW);
    ensure(lines.length * (size + 3));
    doc.text(lines, margin, cursorY);
    cursorY += lines.length * (size + 3) + 4;
  };
  const row = (k: string, v: string) => {
    ensure(18);
    doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(110);
    doc.text(ascii(k), margin, cursorY);
    doc.setTextColor(15, 23, 42);
    const vLines = doc.splitTextToSize(ascii(v), contentW - 140);
    doc.text(vLines, margin + 140, cursorY);
    cursorY += Math.max(14, vLines.length * 13);
  };
  const bullets = (items: string[]) => {
    items.forEach((it) => {
      const lines = doc.splitTextToSize("- " + ascii(it), contentW - 12);
      ensure(lines.length * 13 + 2);
      doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(40);
      doc.text(lines, margin + 6, cursorY);
      cursorY += lines.length * 13 + 2;
    });
    cursorY += 6;
  };

  // --- summary page ---
  newPage();
  heading("Trip Summary", title);
  para(itinerary.summary || "");
  if (itinerary.best_time_advice) para(itinerary.best_time_advice, 10, [80, 80, 80]);
  row("Cities", (itinerary.cities || []).join(", "));
  if (itinerary.local_currency) row("Local currency", itinerary.local_currency);

  // --- budget ---
  heading("Budget breakdown");
  const b = itinerary.budget || ({} as any);
  const cur = b.currency || "USD";
  (
    [
      ["Flights", b.flights],
      ["Accommodation", b.accommodation],
      ["Food", b.food],
      ["Transportation", b.transportation],
      ["Activities", b.activities],
      ["Insurance", b.insurance],
      ["Emergency reserve", b.emergency_reserve],
      ["Misc", b.misc],
    ] as [string, number | undefined][]
  ).forEach(([k, v]) => { if (typeof v === "number") row(k, `${v.toLocaleString()} ${cur}`); });
  if (typeof b.total === "number") row("TOTAL", `${b.total.toLocaleString()} ${cur}`);
  if (typeof b.min_total === "number" || typeof b.comfortable_total === "number") {
    row("Range", `${(b.min_total ?? b.total ?? 0).toLocaleString()} - ${(b.comfortable_total ?? b.total ?? 0).toLocaleString()} ${cur}`);
  }

  // --- flights ---
  if (itinerary.flights?.length) {
    heading("Flights");
    itinerary.flights.forEach((f) => {
      row(`${f.origin} -> ${f.destination}`,
        `${formatRange(f.round_trip_price)} | ${f.stops ?? "—"} stops | ${f.duration_hours ?? "—"}h${f.note ? " | " + f.note : ""}`);
    });
  }

  // --- day by day ---
  heading("Day by day");
  (itinerary.days || []).forEach((d) => {
    ensure(60);
    doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(15, 23, 42);
    doc.text(ascii(`Day ${d.day} - ${d.city} - ${d.title}`), margin, cursorY);
    cursorY += 14;
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(110);
    doc.text(ascii(`${d.date}${d.walking_distance_km ? ` * ${d.walking_distance_km} km walking` : ""}${d.travel_time_minutes ? ` * ${d.travel_time_minutes} min transit` : ""}`), margin, cursorY);
    cursorY += 14;
    (d.activities || []).forEach((a) => {
      const line = `${a.time}  ${a.title}`;
      const desc = a.description ? `         ${a.description}` : "";
      const l1 = doc.splitTextToSize(ascii(line), contentW);
      const l2 = desc ? doc.splitTextToSize(ascii(desc), contentW) : [];
      ensure((l1.length + l2.length) * 12 + 4);
      doc.setFont("helvetica", "bold").setFontSize(10).setTextColor(15, 23, 42);
      doc.text(l1, margin, cursorY);
      cursorY += l1.length * 12;
      if (l2.length) {
        doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(80);
        doc.text(l2, margin, cursorY);
        cursorY += l2.length * 12;
      }
      cursorY += 2;
    });
    cursorY += 8;
  });

  // --- hotels / restaurants / attractions ---
  if (itinerary.hotels?.length) {
    heading("Hotels");
    itinerary.hotels.forEach((h) =>
      row(h.name, `${h.city}${h.area ? " / " + h.area : ""} | ${h.tier ?? h.type}${h.nightly_price ? " | " + formatRange(h.nightly_price) + "/night" : ""}`),
    );
  }
  if (itinerary.restaurants?.length) {
    heading("Restaurants");
    itinerary.restaurants.forEach((r) =>
      row(r.name, `${r.city} | ${r.cuisine}${r.average_meal_price ? " | " + formatRange(r.average_meal_price) : ""}`),
    );
  }
  if (itinerary.attractions?.length) {
    heading("Attractions");
    itinerary.attractions.forEach((a) =>
      row(a.name, `${a.city} | ${a.note}${a.ticket_price ? " | " + formatRange(a.ticket_price) : ""}`),
    );
  }

  if (itinerary.transport_legs?.length) {
    heading("Transportation");
    itinerary.transport_legs.forEach((t) =>
      row(`${t.from} -> ${t.to}`, `${t.mode}${t.duration_minutes ? " | " + t.duration_minutes + " min" : ""}${t.price ? " | " + formatRange(t.price) : ""}${t.reason ? " | " + t.reason : ""}`),
    );
  }
  if (itinerary.transportation_suggestions?.length) bullets(itinerary.transportation_suggestions);

  if (itinerary.weather_expectations?.length) { heading("Weather expectations"); bullets(itinerary.weather_expectations); }
  if (itinerary.packing_checklist?.length) { heading("Packing checklist"); bullets(itinerary.packing_checklist); }
  if (itinerary.travel_tips?.length) { heading("Travel tips"); bullets(itinerary.travel_tips); }
  if (itinerary.safety_advice?.length) { heading("Safety advice"); bullets(itinerary.safety_advice); }

  // --- footer page numbers ---
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(140);
    if (i > 1) doc.text(`Generated by Meridias`, margin, pageH - 18);
    doc.text(`${i} / ${total}`, pageW - margin, pageH - 18, { align: "right" });
  }

  return doc;
}

export function downloadTripPdf(opts: PdfOptions, filename?: string) {
  const doc = buildTripPdf(opts);
  doc.save(filename ?? `${opts.title.replace(/[^\w]+/g, "-").toLowerCase()}.pdf`);
}