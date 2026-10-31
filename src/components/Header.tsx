import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { friendlyAuthError } from "@/lib/auth-errors";

export function Header() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      // Cancel in-flight queries before the session goes away so protected
      // fetches don't 401 in a storm, then clear the cache so a Back
      // navigation can't restore a shell hydrated from protected data.
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("Signed out.");
      navigate({ to: "/auth", search: { redirect: undefined }, replace: true });
    } catch (err) {
      toast.error(friendlyAuthError(err, "Could not sign out."));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border px-5 py-3 flex justify-between items-center">
      <Logo />
      <div className="hidden md:flex items-center gap-6 text-[11px] font-mono uppercase text-muted-foreground">
        <a href="/#features" className="hover:text-foreground transition-colors">Features</a>
        <a href="/#example" className="hover:text-foreground transition-colors">Example</a>
        <a href="/#pricing" className="hover:text-foreground transition-colors">Pricing</a>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        {user ? (
          <>
            <Link to="/dashboard" className="text-xs font-mono font-medium border border-foreground px-3 py-1.5 hover:bg-foreground hover:text-background transition-colors">
              DASHBOARD
            </Link>
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
              className="text-xs font-mono font-medium border border-border px-3 py-1.5 hover:bg-muted transition-colors disabled:opacity-50"
            >
              {signingOut ? "…" : "LOGOUT"}
            </button>
          </>
        ) : (
          <>
            <Link to="/auth" search={{ redirect: undefined }} className="hidden sm:inline-block text-xs font-mono font-medium border border-border px-3 py-1.5 hover:bg-muted transition-colors">
              SIGN IN
            </Link>
            <Link to="/auth" search={{ redirect: undefined }} className="text-xs font-mono font-medium bg-foreground text-background px-3 py-1.5 hover:opacity-90 transition-opacity">
              GET STARTED
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}