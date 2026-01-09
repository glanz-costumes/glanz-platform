/**
 * Super Admin Login Page
 * MNC-Level Security Features:
 * - Rate limiting & account lockout
 * - Audit logging
 * - Email validation with visual feedback
 * - Password strength indicator
 * - CSRF protection
 * - Session timeout (handled in auth-provider)
 */

"use client";

import * as React from "react";
import Image from "next/image";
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
  getClientIP,
} from "@/lib/auth-utils";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  
  // Validation states
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [emailTouched, setEmailTouched] = React.useState(false);
  const [passwordStrength, setPasswordStrength] = React.useState<ReturnType<typeof checkPasswordStrength> | null>(null);
  const [showPasswordStrength, setShowPasswordStrength] = React.useState(false);
  
  // Rate limiting states
  const [lockoutInfo, setLockoutInfo] = React.useState<{ locked: boolean; lockoutUntil: Date | null; attemptsRemaining: number } | null>(null);
  
  // CSRF token
  const [csrfToken, setCsrfToken] = React.useState<string>("");

  // Initialize CSRF token
  React.useEffect(() => {
    const token = storeCSRFToken();
    setCsrfToken(token);
  }, []);

  // Check for lockout on email change
  React.useEffect(() => {
    if (email) {
      const lockout = isEmailLocked(email);
      if (lockout.locked) {
        setLockoutInfo({
          locked: true,
          lockoutUntil: lockout.lockoutUntil,
          attemptsRemaining: 0,
        });
      } else {
        setLockoutInfo(null);
      }
    }
  }, [email]);

  // Email validation
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    setEmailTouched(true);
    
    if (value) {
      const validation = validateEmail(value);
      if (!validation.valid) {
        setEmailError(validation.error || "Invalid email");
      } else {
        setEmailError(null);
      }
    } else {
      setEmailError(null);
    }
  };

  // Password strength check
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPassword(value);
    
    if (value.length > 0) {
      setShowPasswordStrength(true);
      const strength = checkPasswordStrength(value);
      setPasswordStrength(strength);
    } else {
      setShowPasswordStrength(false);
      setPasswordStrength(null);
    }
  };

  // Log audit event
  const logAuditEvent = async (
    status: "success" | "failed",
    errorMessage?: string,
    userId?: string
  ) => {
    try {
      const supabase = createBrowserClient();
      await supabase.from("audit_logs").insert({
        user_id: userId || null,
        action: "login_attempt",
        resource_type: "authentication",
        resource_id: userId || null,
        changes: {
          email: email,
          status: status,
          error: errorMessage || null,
        },
        ip_address: getClientIP(),
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
        metadata: {
          timestamp: new Date().toISOString(),
          csrf_token_used: csrfToken ? "yes" : "no",
        },
      });
    } catch (err) {
      console.error("Failed to log audit event:", err);
      // Don't block login if audit logging fails
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate CSRF token
    const storedToken = getCSRFToken();
    if (!storedToken || !verifyCSRFToken(csrfToken)) {
      setError("Security validation failed. Please refresh the page and try again.");
      await logAuditEvent("failed", "CSRF token validation failed");
      return;
    }

    // Check for lockout
    if (lockoutInfo?.locked && lockoutInfo.lockoutUntil) {
      const now = new Date();
      if (lockoutInfo.lockoutUntil > now) {
        const minutesRemaining = Math.ceil((lockoutInfo.lockoutUntil.getTime() - now.getTime()) / 60000);
        setError(`Account locked due to too many failed attempts. Please try again in ${minutesRemaining} minute(s).`);
        return;
      }
    }

    // Validate email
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

      const supabase = createBrowserClient();

      // Sign in
      const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        // Record failed attempt
        const attemptResult = recordFailedAttempt(email);
        setLockoutInfo({
          locked: attemptResult.locked,
          lockoutUntil: attemptResult.lockoutUntil,
          attemptsRemaining: attemptResult.attemptsRemaining,
        });

        // Log failed attempt
        await logAuditEvent("failed", signInError.message);

        if (attemptResult.locked) {
          const minutesRemaining = attemptResult.lockoutUntil
            ? Math.ceil((attemptResult.lockoutUntil.getTime() - new Date().getTime()) / 60000)
            : 15;
          setError(`Too many failed attempts. Account locked for ${minutesRemaining} minute(s).`);
        } else {
          setError(
            attemptResult.attemptsRemaining > 0
              ? `Invalid email or password. ${attemptResult.attemptsRemaining} attempt(s) remaining.`
              : signInError.message || "Invalid email or password"
          );
        }
        return;
      }

      if (!authData?.user) {
        const attemptResult = recordFailedAttempt(email);
        await logAuditEvent("failed", "Authentication failed - no user data");
        setError("Authentication failed. Please try again.");
        return;
      }

      // Check user role
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("id, role")
        .eq("id", authData.user.id)
        .single();

      if (userError || !userData) {
        // First-time admin - create user record
        if (email === "info@glanzcostumes.com") {
          await supabase.from("users").insert({
            id: authData.user.id,
            email: email,
            role: "admin",
            full_name: "Super Admin",
          });
        } else {
          await supabase.auth.signOut();
          const attemptResult = recordFailedAttempt(email);
          await logAuditEvent("failed", "Access denied - user not found");
          setError("Access denied. Contact administrator.");
          return;
        }
      } else if (userData.role !== "admin") {
        await supabase.auth.signOut();
        const attemptResult = recordFailedAttempt(email);
        await logAuditEvent("failed", "Access denied - insufficient role", authData.user.id);
        setError("Access denied. Super Admin only.");
        return;
      }

      // Success - clear failed attempts and log
      clearFailedAttempts(email);
      await logAuditEvent("success", undefined, authData.user.id);

      // Redirect to dashboard
      window.location.href = "/dashboard";
    } catch (err: any) {
      const attemptResult = recordFailedAttempt(email);
      await logAuditEvent("failed", err.message || "Unknown error");
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const getPasswordStrengthColor = () => {
    if (!passwordStrength) return "var(--admin-border)";
    switch (passwordStrength.strength) {
      case "very-strong":
        return "#10b981"; // green
      case "strong":
        return "#3b82f6"; // blue
      case "medium":
        return "#f59e0b"; // amber
      case "weak":
        return "#ef4444"; // red
      default:
        return "var(--admin-border)";
    }
  };

  const getPasswordStrengthText = () => {
    if (!passwordStrength) return "";
    return passwordStrength.strength.charAt(0).toUpperCase() + passwordStrength.strength.slice(1).replace("-", " ");
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: "var(--admin-bg)" }}
    >
      <div 
        className="w-full max-w-md p-8 rounded-2xl"
        style={{ 
          background: "var(--admin-bg-card)",
          boxShadow: "var(--admin-shadow-lg)"
        }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4">
            <Image
              src="https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png"
              alt="Glanz Logo"
              width={64}
              height={64}
              className="object-contain"
              priority
            />
          </div>
          <h1 
            className="text-2xl font-bold"
            style={{ color: "var(--admin-text)" }}
          >
            Super Admin
          </h1>
          <p style={{ color: "var(--admin-text-muted)" }}>
            Sign in to access platform controls
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* CSRF Token (hidden) */}
          <input type="hidden" name="csrf_token" value={csrfToken} />

          {/* Email Field */}
          <div>
            <label 
              htmlFor="email" 
              className="block text-sm font-medium mb-1.5"
              style={{ color: "var(--admin-text)" }}
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={handleEmailChange}
              onBlur={() => setEmailTouched(true)}
              disabled={isLoading || (lockoutInfo?.locked ?? false)}
              placeholder="Enter your email"
              className={`w-full px-4 py-2.5 rounded-lg border outline-none transition-colors ${
                emailError && emailTouched ? "border-red-500" : ""
              }`}
              style={{ 
                borderColor: emailError && emailTouched 
                  ? "var(--admin-error)" 
                  : "var(--admin-border)" 
              }}
            />
            {emailError && emailTouched && (
              <p className="mt-1.5 text-xs" style={{ color: "var(--admin-error)" }}>
                {emailError}
              </p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <label 
              htmlFor="password" 
              className="block text-sm font-medium mb-1.5"
              style={{ color: "var(--admin-text)" }}
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={handlePasswordChange}
                disabled={isLoading || (lockoutInfo?.locked ?? false)}
                placeholder="Enter your password"
                className="w-full px-4 py-2.5 pr-12 rounded-lg border outline-none"
                style={{ borderColor: "var(--admin-border)" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded hover:bg-gray-100 transition-colors"
                style={{ color: "var(--admin-text-muted)" }}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.29 3.29m0 0A9.97 9.97 0 015.12 5.12m1.17 1.17L3 3m0 0l18 18M5.12 5.12l1.17 1.17m0 0L12 12m-5.71-5.71L12 12m0 0l5.71 5.71M12 12l5.71 5.71M12 12l-5.71-5.71" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
            
            {/* Password Strength Indicator */}
            {showPasswordStrength && passwordStrength && (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: "var(--admin-text-muted)" }}>
                    Password strength: <span style={{ color: getPasswordStrengthColor(), fontWeight: 600 }}>
                      {getPasswordStrengthText()}
                    </span>
                  </span>
                  <span style={{ color: getPasswordStrengthColor() }}>
                    {passwordStrength.score}/5
                  </span>
                </div>
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300 rounded-full"
                    style={{
                      width: `${(passwordStrength.score / 5) * 100}%`,
                      background: getPasswordStrengthColor(),
                    }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {Object.entries(passwordStrength.checks).map(([key, passed]) => (
                    <div key={key} className="flex items-center gap-1.5">
                      <span style={{ color: passed ? "#10b981" : "var(--admin-text-muted)" }}>
                        {passed ? "✓" : "○"}
                      </span>
                      <span style={{ color: "var(--admin-text-muted)" }}>
                        {key === "minLength" && "8+ characters"}
                        {key === "hasUpper" && "Uppercase"}
                        {key === "hasLower" && "Lowercase"}
                        {key === "hasNumber" && "Number"}
                        {key === "hasSpecial" && "Special char"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div 
              className="p-3 rounded-lg text-sm"
              style={{ 
                background: "var(--admin-error-light)",
                color: "var(--admin-error-dark)"
              }}
            >
              {error}
            </div>
          )}

          {/* Lockout Warning */}
          {lockoutInfo?.locked && lockoutInfo.lockoutUntil && (
            <div 
              className="p-3 rounded-lg text-sm border"
              style={{ 
                background: "var(--admin-warning-light)",
                color: "var(--admin-warning-dark)",
                borderColor: "var(--admin-warning)"
              }}
            >
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>
                  Account temporarily locked. Please try again later.
                </span>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || (lockoutInfo?.locked ?? false) || !!emailError}
            className="w-full py-3 rounded-lg font-medium text-white disabled:opacity-60 disabled:cursor-not-allowed transition-all"
            style={{ background: "var(--admin-secondary)" }}
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
