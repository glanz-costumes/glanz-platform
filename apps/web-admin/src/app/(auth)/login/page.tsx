/**
 * Super Admin Login Page
 * Premium split-card layout: branding left, form right.
 * Security: rate limiting, CSRF, validation, password strength, lockout.
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@glanz/supabase-client";
import {
  validateEmail,
  checkPasswordStrength,
  isEmailLocked,
  recordFailedAttempt,
  clearFailedAttempts,
  storeCSRFToken,
  getCSRFToken,
  verifyCSRFToken,
} from "@/lib/auth-utils";

const FEATURES = [
  "Secure Authentication",
  "Role-Based Access",
  "Real-Time Updates",
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [emailTouched, setEmailTouched] = React.useState(false);
  const [passwordStrength, setPasswordStrength] = React.useState<ReturnType<typeof checkPasswordStrength> | null>(null);
  const [showPasswordStrength, setShowPasswordStrength] = React.useState(false);
  const [lockoutInfo, setLockoutInfo] = React.useState<{ locked: boolean; lockoutUntil: Date | null; attemptsRemaining: number } | null>(null);
  const [unlocking, setUnlocking] = React.useState(false);
  const [csrfToken, setCsrfToken] = React.useState<string>("");
  const [csrfLoading, setCsrfLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchCSRFToken = async () => {
      try {
        const response = await fetch("/api/auth/login", { method: "GET", credentials: "include" });
        if (response.ok) {
          const data = await response.json();
          setCsrfToken(data.csrfToken);
          if (typeof window !== "undefined") sessionStorage.setItem("csrf_token", data.csrfToken);
        } else {
          setCsrfToken(storeCSRFToken());
        }
      } catch {
        setCsrfToken(storeCSRFToken());
      } finally {
        setCsrfLoading(false);
      }
    };
    fetchCSRFToken();
  }, []);

  React.useEffect(() => {
    if (email) {
      const lockout = isEmailLocked(email);
      setLockoutInfo(lockout.locked ? { locked: true, lockoutUntil: lockout.lockoutUntil!, attemptsRemaining: 0 } : null);
    } else {
      setLockoutInfo(null);
    }
  }, [email]);

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    setEmailTouched(true);
    if (value) {
      const validation = validateEmail(value);
      setEmailError(validation.valid ? null : (validation.error || "Invalid email"));
    } else {
      setEmailError(null);
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPassword(value);
    if (value.length > 0) {
      setShowPasswordStrength(true);
      setPasswordStrength(checkPasswordStrength(value));
    } else {
      setShowPasswordStrength(false);
      setPasswordStrength(null);
    }
  };

  const handleUnlockAccount = async () => {
    if (!email || !lockoutInfo?.locked) return;
    setUnlocking(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/clear-lockout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLockoutInfo(null);
        setError(null);
      } else if (res.status === 401 || res.status === 403) {
        setError("Contact an administrator to unlock your account.");
      } else {
        setError(data.error || "Could not unlock. In dev, run: npx tsx apps/web-admin/scripts/clear-lockout-direct.ts " + email);
      }
    } catch {
      setError("Could not unlock. In dev, run: npx tsx apps/web-admin/scripts/clear-lockout-direct.ts " + email);
    } finally {
      setUnlocking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (csrfLoading || !csrfToken) {
      setError("Security token not ready. Please wait...");
      return;
    }
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      setError(emailValidation.error || "Please enter a valid email address");
      setEmailError(emailValidation.error || "Invalid email");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      setEmailError(null);

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password, csrfToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429 || response.status === 401) {
          setLockoutInfo({
            locked: !!data.lockoutUntil,
            lockoutUntil: data.lockoutUntil ? new Date(data.lockoutUntil) : null,
            attemptsRemaining: data.attemptsRemaining ?? 0,
          });
        }
        setError(data.error || (response.status === 401 ? "Invalid email or password" : "An error occurred. Please try again."));
        return;
      }

      if (data.success && data.session) {
        const supabase = createBrowserClient();
        await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        clearFailedAttempts(email);
        setLockoutInfo(null);
        window.location.href = "/dashboard";
      } else {
        setError("Authentication failed. Please try again.");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const getPasswordStrengthColor = () => {
    if (!passwordStrength) return "var(--admin-border)";
    switch (passwordStrength.strength) {
      case "very-strong": return "#10b981";
      case "strong": return "#3b82f6";
      case "medium": return "#f59e0b";
      case "weak": return "#ef4444";
      default: return "var(--admin-border)";
    }
  };
  const getPasswordStrengthText = () =>
    passwordStrength ? passwordStrength.strength.charAt(0).toUpperCase() + passwordStrength.strength.slice(1).replace("-", " ") : "";

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "var(--admin-bg)", fontFamily: "var(--admin-font-family)" }}>
      <div
        className="w-full max-w-4xl rounded-3xl overflow-hidden flex flex-col md:flex-row"
        style={{
          background: "var(--admin-bg-card)",
          boxShadow: "var(--admin-shadow-xl)",
          minHeight: "560px",
        }}
      >
        {/* Left panel – branding */}
        <div
          className="md:w-[42%] p-8 md:p-10 flex flex-col justify-between text-white"
          style={{ background: "var(--admin-secondary-dark)" }}
        >
          <div>
            <div className="flex items-center justify-center w-14 h-14 rounded-full mb-6 overflow-hidden bg-white">
              <img
                src="https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png"
                alt="Glanz"
                className="w-full h-full object-contain p-1.5"
              />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Glanz Admin</h2>
            <p className="mt-2 text-sm opacity-90">Admin Panel</p>
          </div>
          <ul className="space-y-4 mt-8">
            {FEATURES.map((label) => (
              <li key={label} className="flex items-center gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.2)" }}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm font-medium opacity-95">{label}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right panel – form */}
        <div className="md:w-[58%] p-8 md:p-10 flex flex-col justify-center">
          <div className="max-w-sm mx-auto w-full">
            <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
              Welcome Back
            </h1>
            <p className="mt-1 text-sm" style={{ color: "var(--admin-text-muted)" }}>
              Sign in to access your admin panel!
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <input type="hidden" name="csrf_token" value={csrfToken} />

              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </span>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={handleEmailChange}
                    onBlur={() => setEmailTouched(true)}
                    disabled={isLoading || (lockoutInfo?.locked ?? false)}
                    placeholder="Enter your email address"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border outline-none transition-colors text-sm ${emailError && emailTouched ? "border-red-500" : ""}`}
                    style={{
                      borderColor: emailError && emailTouched ? "var(--admin-error)" : "var(--admin-border)",
                      background: "var(--admin-bg-card)",
                    }}
                  />
                </div>
                {emailError && emailTouched && (
                  <p className="mt-1.5 text-xs" style={{ color: "var(--admin-error)" }}>{emailError}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  Password
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </span>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={handlePasswordChange}
                    disabled={isLoading || (lockoutInfo?.locked ?? false)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-12 py-3 rounded-xl border outline-none text-sm"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                    style={{ color: "var(--admin-text-muted)" }}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.29 3.29m0 0A9.97 9.97 0 015.12 5.12m1.17 1.17L3 3m0 0l18 18M5.12 5.12l1.17 1.17" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {showPasswordStrength && passwordStrength && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span style={{ color: "var(--admin-text-muted)" }}>
                        Strength: <span style={{ color: getPasswordStrengthColor(), fontWeight: 600 }}>{getPasswordStrengthText()}</span>
                      </span>
                      <span style={{ color: getPasswordStrengthColor() }}>{passwordStrength.score}/5</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--admin-border)" }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${(passwordStrength.score / 5) * 100}%`, background: getPasswordStrengthColor() }} />
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-xl text-sm" style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}>
                  {error}
                </div>
              )}

              {lockoutInfo?.locked && lockoutInfo.lockoutUntil && (
                <div className="p-3 rounded-xl text-sm space-y-2" style={{ background: "var(--admin-warning-light)", color: "var(--admin-warning-dark)", border: "1px solid var(--admin-warning)" }}>
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>Account temporarily locked after too many failed attempts.</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleUnlockAccount}
                    disabled={unlocking || !email}
                    className="text-sm font-medium underline hover:no-underline disabled:opacity-50"
                    style={{ color: "var(--admin-secondary)" }}
                  >
                    {unlocking ? "Unlocking..." : "Unlock my account"}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading || csrfLoading || (lockoutInfo?.locked ?? false) || !!emailError}
                className="w-full py-3.5 rounded-xl font-semibold text-white disabled:opacity-60 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                style={{ background: "var(--admin-secondary)" }}
              >
                {csrfLoading ? "Loading..." : isLoading ? "Signing in..." : "Sign In"}
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </form>

            <p className="mt-6 text-center text-sm" style={{ color: "var(--admin-text-muted)" }}>
              Need help?{" "}
              <a href="#" className="font-medium hover:underline" style={{ color: "var(--admin-secondary)" }}>
                Contact support
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
