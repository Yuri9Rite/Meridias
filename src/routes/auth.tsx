import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Check, Loader2, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { friendlyAuthError } from "@/lib/auth-errors";
import { checkPassword, isPasswordStrong, isValidEmail, passwordStrength } from "@/lib/password";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — Meridias" }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    redirect: typeof s.redirect === "string" ? s.redirect : undefined,
  }),
  component: AuthPage,
});

function safeRedirect(target: string | undefined): string {
  if (!target) return "/dashboard";
  // Only allow same-origin relative paths starting with "/"
  if (target.startsWith("/") && !target.startsWith("//")) return target;
  return "/dashboard";
}

function AuthPage() {
  const navigate = useNavigate();
  const search = useSearch({ from: "/auth" });
  const intended = safeRedirect(search.redirect);

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string; name?: string }>({});
  const submittedRef = useRef(false);

  const pwChecks = useMemo(() => checkPassword(password), [password]);
  const pwStrength = useMemo(() => passwordStrength(password), [password]);

  const resolvePostLoginPath = () => {
    try {
      const stored = sessionStorage.getItem("meridias-post-login-redirect");
      if (stored) {
        sessionStorage.removeItem("meridias-post-login-redirect");
        return safeRedirect(stored);
      }
    } catch {}
    return intended;
  };

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled && data.session) navigate({ to: resolvePostLoginPath(), replace: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) navigate({ to: resolvePostLoginPath(), replace: true });
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [navigate, intended]);

  function validate(): boolean {
    const errs: typeof fieldErrors = {};
    if (!isValidEmail(email)) errs.email = "Please enter a valid email address.";
    if (mode !== "forgot") {
      if (!password) errs.password = "Password is required.";
      else if (mode === "signup" && !isPasswordStrong(password))
        errs.password = "Password does not meet all requirements.";
      else if (mode === "signin" && password.length < 6)
        errs.password = "Password is too short.";
    }
    if (mode === "signup" && name.trim().length < 2) errs.name = "Please enter your full name.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || submittedRef.current) return;
    if (!validate()) return;
    submittedRef.current = true;
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: { full_name: name.trim() },
          },
        });
        if (error) throw error;
        // If email confirmation is enabled, no session is returned.
        if (!data.session) {
          toast.success("Account created. Please check your email to verify your account.");
          setMode("signin");
          setPassword("");
        } else {
          toast.success("Account created. Welcome aboard.");
        }
      } else if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        toast.success("Welcome back.");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("If an account exists, a reset link has been sent.");
        setMode("signin");
      }
    } catch (err) {
      toast.error(friendlyAuthError(err));
    } finally {
      setLoading(false);
      submittedRef.current = false;
    }
  };

  const handleGoogle = async () => {
    if (loading) return;
    setLoading(true);
    try {
      // Stash intended path so we can return to it after OAuth redirect.
      try {
        sessionStorage.setItem("meridias-post-login-redirect", intended);
      } catch {}
      const redirectTo =
        intended !== "/dashboard"
          ? `${window.location.origin}/auth?redirect=${encodeURIComponent(intended)}`
          : `${window.location.origin}/auth`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        toast.error(friendlyAuthError(error, "Google sign-in failed. Please try again."));
        setLoading(false);
      }
      // Browser navigates away to Google when successful.
    } catch (err) {
      toast.error(friendlyAuthError(err, "Google sign-in failed. Please try again."));
      setLoading(false);
    }
  };

  const title =
    mode === "signin" ? "Welcome back." : mode === "signup" ? "Create account." : "Reset password.";
  const submitLabel =
    mode === "signin" ? "SIGN IN" : mode === "signup" ? "CREATE ACCOUNT" : "SEND RESET LINK";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <Logo />
        <Link to="/" className="text-xs font-mono flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3" aria-hidden /> HOME
        </Link>
      </div>

      <main className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-sm">
          <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">— Access</p>
          <h1 className="text-3xl font-bold tracking-tighter mb-8">{title}</h1>

          {mode !== "forgot" && (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                aria-label="Continue with Google"
                className="w-full border border-border py-3 px-4 font-medium text-sm mb-4 flex items-center justify-center gap-3 hover:bg-muted transition-colors disabled:opacity-50"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <div className="flex items-center gap-3 my-6" aria-hidden>
                <div className="flex-1 h-px bg-border" />
                <span className="text-[10px] font-mono text-muted-foreground">OR EMAIL</span>
                <div className="flex-1 h-px bg-border" />
              </div>
            </>
          )}

          <form onSubmit={handleEmail} className="space-y-3" noValidate>
            {mode === "signup" && (
              <div>
                <label htmlFor="name" className="sr-only">Full name</label>
                <input
                  id="name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  aria-invalid={!!fieldErrors.name}
                  className="w-full border border-border bg-background py-3 px-4 text-sm focus:outline-none focus:border-foreground"
                />
                {fieldErrors.name && <p className="text-xs text-destructive mt-1">{fieldErrors.name}</p>}
              </div>
            )}
            <div>
              <label htmlFor="email" className="sr-only">Email address</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                aria-invalid={!!fieldErrors.email}
                className="w-full border border-border bg-background py-3 px-4 text-sm focus:outline-none focus:border-foreground"
              />
              {fieldErrors.email && <p className="text-xs text-destructive mt-1">{fieldErrors.email}</p>}
            </div>

            {mode !== "forgot" && (
              <div>
                <label htmlFor="password" className="sr-only">Password</label>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  aria-invalid={!!fieldErrors.password}
                  className="w-full border border-border bg-background py-3 px-4 text-sm focus:outline-none focus:border-foreground"
                />
                {fieldErrors.password && <p className="text-xs text-destructive mt-1">{fieldErrors.password}</p>}

                {mode === "signup" && password && (
                  <div className="mt-3 space-y-2" aria-live="polite">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1 bg-muted rounded overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${(pwStrength.score / 5) * 100}%`,
                            background:
                              pwStrength.score <= 2 ? "#dc2626" : pwStrength.score <= 3 ? "#f59e0b" : "#16a34a",
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground w-20 text-right">
                        {pwStrength.label}
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {pwChecks.map((c) => (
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
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-foreground text-background py-3 px-4 font-medium text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {submitLabel}
            </button>
          </form>

          {mode === "signin" && (
            <div className="flex justify-between items-center mt-4 text-xs">
              <button
                type="button"
                onClick={() => setMode("forgot")}
                className="text-muted-foreground hover:text-foreground underline underline-offset-2"
              >
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="text-foreground font-medium underline underline-offset-2"
              >
                Create account
              </button>
            </div>
          )}
          {mode === "signup" && (
            <p className="text-xs text-center text-muted-foreground mt-6">
              Have an account?{" "}
              <button onClick={() => setMode("signin")} className="text-foreground font-medium underline underline-offset-2">
                Sign in
              </button>
            </p>
          )}
          {mode === "forgot" && (
            <p className="text-xs text-center text-muted-foreground mt-6">
              Remembered it?{" "}
              <button onClick={() => setMode("signin")} className="text-foreground font-medium underline underline-offset-2">
                Back to sign in
              </button>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
  );
}