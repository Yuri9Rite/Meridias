// Friendly mapping for Supabase / OAuth errors. Never expose raw codes.
export function friendlyAuthError(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const raw = (err as any)?.message ?? (typeof err === "string" ? err : "");
  const msg = String(raw).toLowerCase();
  if (!msg) return fallback;

  if (msg.includes("invalid login") || msg.includes("invalid credentials") || msg.includes("invalid_grant"))
    return "Incorrect email or password.";
  if (msg.includes("email not confirmed") || msg.includes("not confirmed"))
    return "Please verify your email before signing in. Check your inbox.";
  if (msg.includes("user already registered") || msg.includes("already registered") || msg.includes("user_already_exists") || msg.includes("duplicate"))
    return "This email is already registered. Try signing in instead.";
  if (msg.includes("user not found")) return "No account found with that email.";
  if (msg.includes("rate limit") || msg.includes("too many") || msg.includes("over_request_rate"))
    return "Too many attempts. Please wait a moment and try again.";
  if (msg.includes("password") && msg.includes("weak")) return "Please choose a stronger password.";
  if (msg.includes("password") && msg.includes("short")) return "Password is too short.";
  if (msg.includes("password") && msg.includes("pwned")) return "This password has appeared in a data breach. Please choose another.";
  if (msg.includes("invalid email") || msg.includes("email_address_invalid")) return "Please enter a valid email address.";
  if (msg.includes("token") && (msg.includes("expired") || msg.includes("invalid"))) return "This link has expired or is invalid. Please request a new one.";
  if (msg.includes("network") || msg.includes("fetch") || msg.includes("failed to fetch") || msg.includes("timeout"))
    return "Network problem. Check your connection and try again.";
  if (msg.includes("popup") && msg.includes("closed")) return "Sign-in window was closed before completing.";
  if (msg.includes("redirect") && msg.includes("uri")) return "Sign-in redirect failed. Please try again.";
  if (msg.includes("oauth") || msg.includes("provider")) return "Google sign-in failed. Please try again.";
  if (msg.includes("session")) return "Your session expired. Please sign in again.";
  return fallback;
}