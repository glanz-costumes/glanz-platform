/**
 * Server-Side Authentication Utilities
 * Rate limiting, CSRF validation, and IP handling
 */

import { NextRequest } from "next/server";
import { createAdminClient, createServerClient } from "@glanz/supabase-client";

// Constants - More lenient in development
const isDevelopment = process.env.NODE_ENV === "development";
export const MAX_LOGIN_ATTEMPTS = isDevelopment ? 10 : 5;
export const LOCKOUT_DURATION_MS = isDevelopment ? 5 * 60 * 1000 : 15 * 60 * 1000; // 5 min dev, 15 min prod
export const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
export const MAX_ATTEMPTS_PER_WINDOW = isDevelopment ? 10 : 3; // More lenient in dev

/**
 * Get client IP address from request
 */
export function getClientIP(request: NextRequest): string {
  // Check various headers for real IP (handles proxies/load balancers)
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  
  const realIP = request.headers.get("x-real-ip");
  if (realIP) {
    return realIP;
  }
  
  // Fallback
  return "unknown";
}

/**
 * Check rate limit for email and IP
 */
export async function checkRateLimit(
  email: string,
  ip: string
): Promise<{
  allowed: boolean;
  attemptsRemaining: number;
  lockoutUntil: Date | null;
  isLocked: boolean;
}> {
  const supabase = createAdminClient();
  const now = new Date();
  const lockoutThreshold = new Date(now.getTime() - LOCKOUT_DURATION_MS);
  const windowStart = new Date(now.getTime() - RATE_LIMIT_WINDOW_MS);

  try {
    // Check for existing lockout (get most recent attempt)
    const { data: lockoutChecks } = await supabase
      .from("login_attempts")
      .select("lockout_until, attempt_count")
      .eq("email", email.toLowerCase())
      .order("last_attempt_at", { ascending: false })
      .limit(1);

    const lockoutCheck = lockoutChecks?.[0];
    if (lockoutCheck?.lockout_until) {
      const lockoutUntil = new Date(lockoutCheck.lockout_until);
      if (lockoutUntil > now) {
        return {
          allowed: false,
          attemptsRemaining: 0,
          lockoutUntil,
          isLocked: true,
        };
      }
      // Lockout expired - clear it
      await supabase
        .from("login_attempts")
        .update({ lockout_until: null })
        .eq("email", email.toLowerCase())
        .not("lockout_until", "is", null);
    }

    // Count recent attempts
    const { data: recentAttempts, count } = await supabase
      .from("login_attempts")
      .select("id", { count: "exact" })
      .eq("email", email.toLowerCase())
      .gte("last_attempt_at", windowStart.toISOString());

    const attemptCount = count || 0;

    // Check window-based rate limit
    if (attemptCount >= MAX_ATTEMPTS_PER_WINDOW) {
      return {
        allowed: false,
        attemptsRemaining: 0,
        lockoutUntil: new Date(now.getTime() + RATE_LIMIT_WINDOW_MS),
        isLocked: false,
      };
    }

    // Count total failed attempts in lockout window
    const { count: totalAttempts } = await supabase
      .from("login_attempts")
      .select("id", { count: "exact" })
      .eq("email", email.toLowerCase())
      .eq("success", false)
      .gte("last_attempt_at", lockoutThreshold.toISOString());

    const remaining = MAX_LOGIN_ATTEMPTS - (totalAttempts || 0);

    return {
      allowed: remaining > 0,
      attemptsRemaining: Math.max(0, remaining),
      lockoutUntil: null,
      isLocked: false,
    };
  } catch (error) {
    console.error("Rate limit check error:", error);
    // On error, allow the request (fail open for availability)
    return {
      allowed: true,
      attemptsRemaining: MAX_LOGIN_ATTEMPTS,
      lockoutUntil: null,
      isLocked: false,
    };
  }
}

/**
 * Record login attempt
 */
export async function recordLoginAttempt(
  email: string,
  ip: string,
  success: boolean,
  errorMessage?: string
): Promise<void> {
  const supabase = createAdminClient();
  const now = new Date();

  try {
    // Get or create attempt record
    const { data: existing } = await supabase
      .from("login_attempts")
      .select("id, attempt_count")
      .eq("email", email.toLowerCase())
      .eq("ip_address", ip)
      .single();

    if (existing) {
      // Update existing record
      const newCount = existing.attempt_count + 1;
      const lockoutUntil =
        !success && newCount >= MAX_LOGIN_ATTEMPTS
          ? new Date(now.getTime() + LOCKOUT_DURATION_MS)
          : null;

      await supabase
        .from("login_attempts")
        .update({
          attempt_count: newCount,
          lockout_until: lockoutUntil,
          last_attempt_at: now.toISOString(),
          success,
          error_message: errorMessage || null,
        })
        .eq("id", existing.id);
    } else {
      // Create new record
      const lockoutUntil =
        !success && 1 >= MAX_LOGIN_ATTEMPTS
          ? new Date(now.getTime() + LOCKOUT_DURATION_MS)
          : null;

      await supabase.from("login_attempts").insert({
        email: email.toLowerCase(),
        ip_address: ip,
        attempt_count: 1,
        lockout_until: lockoutUntil,
        last_attempt_at: now.toISOString(),
        success,
        error_message: errorMessage || null,
      });
    }

    // If successful, clear old failed attempts
    if (success) {
      await supabase
        .from("login_attempts")
        .delete()
        .eq("email", email.toLowerCase())
        .eq("success", false);
    }
  } catch (error) {
    console.error("Failed to record login attempt:", error);
    // Don't throw - audit logging shouldn't block login
  }
}

/**
 * Validate CSRF token (server-side)
 */
export function validateCSRF(
  request: NextRequest,
  bodyToken: string
): { valid: boolean; error?: string } {
  // Get token from cookie
  const cookieToken = request.cookies.get("csrf_token")?.value;

  if (!cookieToken) {
    return { valid: false, error: "CSRF token cookie not found" };
  }

  if (!bodyToken) {
    return { valid: false, error: "CSRF token not provided in request" };
  }

  // Verify tokens match (double-submit pattern)
  if (cookieToken !== bodyToken) {
    return { valid: false, error: "CSRF token mismatch" };
  }

  // Verify Origin header
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const expectedOrigin = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");

  if (origin && expectedOrigin && !origin.startsWith(expectedOrigin)) {
    return { valid: false, error: "Invalid origin" };
  }

  if (!origin && referer && expectedOrigin && !referer.startsWith(expectedOrigin)) {
    return { valid: false, error: "Invalid referer" };
  }

  return { valid: true };
}

/**
 * Generate CSRF token
 */
export function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    // Fallback
    for (let i = 0; i < array.length; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Validate email format
 */
export function validateEmail(email: string): { valid: boolean; error?: string } {
  if (!email) {
    return { valid: false, error: "Email is required" };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: "Please enter a valid email address" };
  }

  if (email.length > 254) {
    return { valid: false, error: "Email is too long" };
  }

  return { valid: true };
}

/**
 * Clear lockout for a specific email (utility function)
 * Useful for development or admin recovery
 */
export async function clearLockout(email: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createAdminClient();
    
    const { error } = await supabase
      .from("login_attempts")
      .update({
        lockout_until: null,
        attempt_count: 0,
      })
      .eq("email", email.toLowerCase());

    if (error) {
      console.error("Failed to clear lockout:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    console.error("Clear lockout error:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Verify admin authentication from request
 * Returns supabase client, user, and any error
 */
export async function verifyAdminAuth(request: NextRequest): Promise<{
  supabase: ReturnType<typeof createAdminClient>;
  user: { id: string; email: string; role: string } | null;
  error: string | null;
}> {
  try {
    const supabase = createAdminClient();
    let authUser: { id: string; email?: string | null } | null = null;
    const authHeader = request.headers.get("authorization");

    // 1. Prefer explicit bearer token from client requests
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.substring(7).trim();
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data.user) {
        return { supabase, user: null, error: "Invalid or expired token" };
      }
      authUser = { id: data.user.id, email: data.user.email };
    }

    // 2. Otherwise read session using Supabase SSR cookie handling
    if (!authUser) {
      const requestSupabase = createServerClient(request.cookies as any);
      const { data, error } = await requestSupabase.auth.getUser();
      if (!error && data.user) {
        authUser = { id: data.user.id, email: data.user.email };
      }
    }

    // 3. Final fallback for legacy custom cookie sessions
    if (!authUser) {
      const cookieName = process.env.NEXT_PUBLIC_AUTH_COOKIE_NAME || "glanz-admin-auth";
      let token: string | undefined;

      const legacyTokenCookie = request.cookies.get(`${cookieName}-access-token`);
      if (legacyTokenCookie?.value) {
        token = legacyTokenCookie.value;
      } else {
        const cookie = request.cookies.get(cookieName);
        if (cookie?.value) {
          try {
            const parsed = JSON.parse(cookie.value);
            token = parsed?.access_token;
          } catch {
            token = cookie.value;
          }
        }
      }

      if (token) {
        const { data, error } = await supabase.auth.getUser(token);
        if (!error && data.user) {
          authUser = { id: data.user.id, email: data.user.email };
        }
      }
    }

    if (!authUser) {
      return { supabase, user: null, error: "No valid authentication session found" };
    }

    // Get user from users table to check role
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("id, email, role")
      .eq("id", authUser.id)
      .single();

    if (userError || !user) {
      return { supabase, user: null, error: "User profile not found" };
    }

    // Verify admin role
    if (user.role !== "admin") {
      return { supabase, user: null, error: "Access denied: Admin role required" };
    }

    return { supabase, user, error: null };
  } catch (error: any) {
    console.error("Auth verification error:", error);
    return { 
      supabase: createAdminClient(), 
      user: null, 
      error: error.message || "Authentication failed" 
    };
  }
}