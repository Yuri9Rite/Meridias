export function MapPlaceholder({ label = "ROUTE PREVIEW", height = "aspect-video" }: { label?: string; height?: string }) {
  return (
    <div className={`relative ${height} w-full bg-muted border border-border overflow-hidden`}>
      <div className="absolute inset-0 map-grid" />
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 240" preserveAspectRatio="none">
        <path d="M 30 200 C 120 60, 220 220, 370 40" stroke="currentColor" strokeWidth="1.5" fill="none" strokeDasharray="4 4" className="text-foreground/40" />
        <circle cx="30" cy="200" r="5" className="fill-accent" />
        <circle cx="200" cy="120" r="4" className="fill-foreground" />
        <circle cx="370" cy="40" r="5" className="fill-accent" />
      </svg>
      <span className="absolute bottom-2 right-2 text-[10px] font-mono text-muted-foreground">{label}</span>
    </div>
  );
}