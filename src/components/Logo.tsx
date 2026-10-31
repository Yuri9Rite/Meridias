import { Link } from "@tanstack/react-router";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2 ${className}`}>
      <span className="relative size-5 rounded-sm bg-foreground flex items-center justify-center">
        <span className="size-1.5 rounded-full bg-background animate-pulse" />
      </span>
      <span className="font-bold tracking-tighter text-lg">
        Meridias<span className="text-accent">.</span>
      </span>
    </Link>
  );
}