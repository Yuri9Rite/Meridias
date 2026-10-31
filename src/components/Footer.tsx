import { ThemeToggle } from "./ThemeToggle";

export function Footer() {
  return (
    <footer className="px-5 py-12 border-t border-border">
      <div className="flex flex-wrap gap-8 justify-between items-start mb-12">
        <div className="space-y-4">
          <div className="text-lg font-bold tracking-tighter">MERIDIAS</div>
          <div className="text-[10px] font-mono text-muted-foreground space-y-1">
            <p>EST. 2026</p>
            <p>BUILT FOR TRAVELERS</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-10 gap-y-6 text-[10px] font-mono">
          <div className="space-y-2">
            <p className="text-muted-foreground/60">PRODUCT</p>
            <a href="/plan" className="block hover:text-accent">PLANNER</a>
            <a href="/dashboard" className="block hover:text-accent">DASHBOARD</a>
            <a href="/#pricing" className="block hover:text-accent">PRICING</a>
          </div>
          <div className="space-y-2">
            <p className="text-muted-foreground/60">LEGAL</p>
            <a href="#" className="block hover:text-accent">PRIVACY</a>
            <a href="#" className="block hover:text-accent">TERMS</a>
            <a href="#" className="block hover:text-accent">CONTACT</a>
          </div>
          <div className="space-y-2">
            <p className="text-muted-foreground/60">RESOURCES</p>
            <a href="#" className="block hover:text-accent">GITHUB</a>
            <div className="flex items-center gap-2 pt-1">
              <select
                aria-label="Language"
                defaultValue="en"
                className="bg-transparent border border-border px-2 py-1 text-[10px] font-mono"
              >
                <option value="en">EN</option>
                <option value="es">ES</option>
                <option value="fr">FR</option>
                <option value="de">DE</option>
                <option value="ja">JA</option>
              </select>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>
      <div className="pt-8 border-t border-border flex justify-between items-center text-[9px] font-mono text-muted-foreground">
        <span>© 2026 MERIDIAS</span>
        <span>DATA FROM OSM</span>
      </div>
    </footer>
  );
}