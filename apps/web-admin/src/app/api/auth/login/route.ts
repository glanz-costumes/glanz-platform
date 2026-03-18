/**
 * Server-Side Login API Route
 * Handles authentication with server-side rate limiting and CSRF protection
 * POST /api/auth/login
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@glanz/supabase-client";
import {
  getClientIP,
  checkRateLimit,
  recordLoginAttempt,
  validateCSRF,
  validateEmail,
  generateCSRFToken,
  MAX_LOGIN_ATTEMPTS,
  LOCKOUT_DURATION_MS,
} from "@/lib/server-auth-utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, csrfToken } = body;

    // Validate required fields
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Validate CSRF token
    if (!csrfToken) {
      return NextResponse.json(
        { error: "CSRF token is required" },
        { status: 400 }
      );
    }

    const csrfValidation = validateCSRF(request, csrfToken);
    if (!csrfValidation.valid) {
      await recordLoginAttempt(email, getClientIP(request), false, csrfValidation.error);
      return NextResponse.json(
        { error: "Security validation failed" },
        { status: 403 }
      );
    }

    // Validate email format
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return NextResponse.json(
        { error: emailValidation.error || "Invalid email format" },
        { status: 400 }
      );
    }

    // Get client IP
    const ip = getClientIP(request);

    // Check rate limit
    const rateLimit = await checkRateLimit(email, ip);
    if (!rateLimit.allowed || rateLimit.isLocked) {
      const errorMessage = rateLimit.isLocked
        ? `Account locked. Please try again after ${Math.ceil(
            (rateLimit.lockoutUntil!.getTime() - new Date().getTime()) / 60000
          )} minute(s).`
        : `Too many attempts. Please try again in a moment.`;

      return NextResponse.json(
        {
          error: errorMessage,
          lockoutUntil: rateLimit.lockoutUntil?.toISOString() || null,
          attemptsRemaining: rateLimit.attemptsRemaining,
        },
        { status: 429 }
      );
    }

    // Authenticate with Supabase using anon client (public auth)
    const publicClient = createClient();
    const { data: authData, error: signInError } = await publicClient.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError || !authData?.user) {
      // Use admin client for recording failed attempt (bypasses RLS)
      const adminClient = createAdminClient();
      await recordLoginAttempt(
        email,
        ip,
        false,
        signInError?.message || "Authentication failed"
      );

      // Check if this failure should trigger lockout
      const newRateLimit = await checkRateLimit(email, ip);
      const shouldLockout = newRateLimit.attemptsRemaining === 0;

      return NextResponse.json(
        {
          error: shouldLockout
            ? `Too many failed attempts. Account locked for ${Math.ceil(
                LOCKOUT_DURATION_MS / 60000
              )} minute(s).`
            : `Invalid email or password. ${newRateLimit.attemptsRemaining} attempt(s) remaining.`,
          attemptsRemaining: newRateLimit.attemptsRemaining,
          lockoutUntil: shouldLockout
            ? new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString()
            : null,
        },
        { status: 401 }
      );
    }

    // Check user role using admin client
    const adminClient = createAdminClient();
    const { data: userData, error: userError } = await adminClient
      .from("users")
      .select("id, role, email, full_name")
      .eq("id", authData.user.id)
      .single();

    // List of super admins who should be automatically created/granted admin role
    const SUPER_ADMINS = ["info@glanzcostumes.com", "pashokbabu.38@gmail.com"];
    const isSuperAdmin = SUPER_ADMINS.includes(email.toLowerCase());

    if (userError || !userData) {
      // First-time admin - create user record
      if (isSuperAdmin) {
        await adminClient.from("users").insert({
          id: authData.user.id,
          email: email.toLowerCase(),
          role: "admin",
          full_name: "Super Admin",
        });
      } else {
        await publicClient.auth.signOut();
        await recordLoginAttempt(email, ip, false, "Access denied - user not found");
        return NextResponse.json(
          { error: "Access denied. Contact administrator." },
          { status: 403 }
        );
      }
    } else if (userData.role !== "admin") {
      // If it's a super admin but role is wrong in DB, fix it
      if (isSuperAdmin) {
        await adminClient
          .from("users")
          .update({ role: "admin" })
          .eq("id", authData.user.id);
      } else {
        await publicClient.auth.signOut();
        await recordLoginAttempt(email, ip, false, "Access denied - insufficient role");
        return NextResponse.json(
          { error: "Access denied. Super Admin only." },
          { status: 403 }
        );
      }
    }

    // Success - record successful attempt and clear failed attempts
    await recordLoginAttempt(email, ip, true);

    // Log audit event
    try {
      await adminClient.from("audit_logs").insert({
        user_id: authData.user.id,
        action: "login_attempt",
        resource_type: "authentication",
        resource_id: authData.user.id,
        changes: {
          email: email,
          status: "success",
        },
        ip_address: ip,
        user_agent: request.headers.get("user-agent") || "unknown",
        metadata: {
          timestamp: new Date().toISOString(),
          csrf_token_used: "yes",
        },
      });
    } catch (auditError) {
      console.error("Failed to log audit event:", auditError);
      // Don't fail login if audit logging fails
    }

    // Create response
    const response = NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        email: userData?.email || email,
        role: userData?.role || "admin",
        fullName: userData?.full_name || "Super Admin",
      },
      session: authData.session,
    });

    // Set auth cookies using standard Supabase SSR format
    // This ensures compatibility with createBrowserClient on the client side
    const supabase = (await import("@glanz/supabase-client")).createServerClient(response.cookies);
    await supabase.auth.setSession({
      access_token: authData.session.access_token,
      refresh_token: authData.session.refresh_token,
    });

    // Also set a legacy single cookie if needed, but set it as httpOnly: false 
    // to avoid potential conflicts with httpOnly: true if it was set before
    const cookieName = process.env.NEXT_PUBLIC_AUTH_COOKIE_NAME || "glanz-admin-auth";
    response.cookies.set(cookieName, JSON.stringify(authData.session), {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Login API error:", error);
    return NextResponse.json(
      { error: "An error occurred. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/login - Get CSRF token
 */
export async function GET(request: NextRequest) {
  try {
    const token = generateCSRFToken();

    const response = NextResponse.json({ csrfToken: token });

    // Set CSRF token as httpOnly cookie (double-submit pattern)
    response.cookies.set("csrf_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 3600, // 1 hour
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("CSRF token generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate security token" },
      { status: 500 }
    );
  }
}
