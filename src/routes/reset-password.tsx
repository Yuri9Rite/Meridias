import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Check, Loader2, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { friendlyAuthError } from "@/lib/auth-errors";
import { checkPassword, isPasswordStrong, passwordStrength } from "@/lib/password";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({ meta: [{ title: "Reset password — Meridias" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const checks = useMemo(() => checkPassword(password), [password]);
  const strength = useMemo(() => passwordStrength(password), [password]);

  useEffect(() => {
    // Supabase places the recovery token in the URL hash, then onAuthStateChange
    // fires PASSWORD_RECOVERY once the session is hydrated.
    let cancelled = false;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setValid(true);
        setReady(true);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      if (data.session && (hash.includes("type=recovery") || hash.includes("access_token"))) {
        setValid(true);
      } else if (data.session) {
        // Already signed in but no recovery hash — still allow setting a new password.
        setValid(true);
      } else {
        setValid(false);
      }
      setReady(true);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!isPasswordStrong(password)) {
      toast.error("Password does not meet all requirements.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password updated. You're signed in.");
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(friendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <Logo />
        <Link to="/auth" search={{ redirect: undefined }} className="text-xs font-mono flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3" aria-hidden /> SIGN IN
        </Link>
      </div>

      <main className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-sm">
          <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">— Recovery</p>
          <h1 className="text-3xl font-bold tracking-tighter mb-8">Set a new password.</h1>

          {!ready ? (
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Verifying reset link…
            </p>
          ) : !valid ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                This reset link is invalid or has expired. Please request a new one.
              </p>
              <Link
                to="/auth"
                search={{ redirect: undefined }}
                className="inline-block bg-foreground text-background py-3 px-4 font-medium text-sm"
              >
                Request new link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              <div>
                <label htmlFor="new-password" className="sr-only">New password</label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="New password"
                  className="w-full border border-border bg-background py-3 px-4 text-sm focus:outline-none focus:border-foreground"
                />
                {password && (
                  <div className="mt-3 space-y-2" aria-live="polite">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1 bg-muted rounded overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${(strength.score / 5) * 100}%`,
                            background: strength.score <= 2 ? "#dc2626" : strength.score <= 3 ? "#f59e0b" : "#16a34a",
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground w-20 text-right">
                        {strength.label}
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {checks.map((c) => (
                        <li key={c.label} className="flex items-center gap-2 text-[11px]">
                          {c.passed ? (
                            <Check className="size-3 text-green-600" aria-hidden />
                          ) : (
                            <X className="size-3 text-muted-foreground" aria-hidden />
                          )}
                          <span className={c.passed ? "text-foreground" : "text-muted-foreground"}>{c.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="confirm-password" className="sr-only">Confirm password</label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full border border-border bg-background py-3 px-4 text-sm focus:outline-none focus:border-foreground"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-foreground text-background py-3 px-4 font-medium text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
                UPDATE PASSWORD
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}