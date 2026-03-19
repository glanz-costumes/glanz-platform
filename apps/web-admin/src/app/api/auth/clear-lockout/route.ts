/**
 * Clear Lockout API Route
 * POST /api/auth/clear-lockout - Clear lockout for an email (development/admin use)
 * 
 * WARNING: This should be protected in production or removed entirely
 */

import { NextRequest, NextResponse } from "next/server";
import { clearLockout, verifyAdminAuth } from "@/lib/server-auth-utils";

export async function POST(request: NextRequest) {
  try {
    // Only allow in development or with proper admin auth
    if (process.env.NODE_ENV === "production") {
      // In production, require admin authentication
      const { user, error: authError } = await verifyAdminAuth(request);
      
      if (authError || !user) {
        return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
      }
    }

    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const result = await clearLockout(email);

    if (!result.success) {
      return NextResponse.json({ error: result.error || "Failed to clear lockout" }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: `Lockout cleared for ${email}` 
    });
  } catch (error: any) {
    console.error("Clear lockout API error:", error);
    return NextResponse.json(
      { error: "An error occurred. Please try again." },
      { status: 500 }
    );
  }
}
