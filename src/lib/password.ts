export interface PasswordCheck {
  label: string;
  passed: boolean;
}

export function checkPassword(pw: string): PasswordCheck[] {
  return [
    { label: "At least 8 characters", passed: pw.length >= 8 },
    { label: "An uppercase letter", passed: /[A-Z]/.test(pw) },
    { label: "A lowercase letter", passed: /[a-z]/.test(pw) },
    { label: "A number", passed: /\d/.test(pw) },
    { label: "A special character", passed: /[^A-Za-z0-9]/.test(pw) },
  ];
}

export function passwordStrength(pw: string): { score: number; label: string } {
  const checks = checkPassword(pw);
  const score = checks.filter((c) => c.passed).length;
  const label = ["Very weak", "Weak", "Fair", "Good", "Strong", "Excellent"][score] ?? "Very weak";
  return { score, label };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isPasswordStrong(pw: string): boolean {
  return checkPassword(pw).every((c) => c.passed);
}