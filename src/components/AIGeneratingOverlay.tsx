import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

const MESSAGES = [
  "✈️ Finding the best destinations...",
  "🗺️ Planning your route...",
  "🍜 Looking for local restaurants...",
  "🏨 Searching accommodations...",
  "🎒 Preparing packing checklist...",
  "🌤️ Checking weather expectations...",
  "🛡️ Adding safety tips...",
];

export function AIGeneratingOverlay() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % MESSAGES.length), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center space-y-6 animate-fade-in">
        <div className="flex justify-center">
          <Loader2 className="size-10 animate-spin" />
        </div>
        <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          — Generating your itinerary
        </p>
        <p key={idx} className="text-xl font-medium tracking-tight animate-fade-in">
          {MESSAGES[idx]}
        </p>
        <div className="h-1 w-full bg-border overflow-hidden">
          <div className="h-full w-1/3 bg-foreground animate-[slide-in-right_1.6s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}