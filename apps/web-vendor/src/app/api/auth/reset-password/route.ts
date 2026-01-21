/**
 * Reset Password API Route
 *
 * Updates user password after OTP verification
 */

import { NextRequest, NextResponse } from "next/server";
import { createBrowserClient, createAdminClient } from "@glanz/supabase-client";

// Helper to validate environment variables
function validateEnv() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey) {
        console.error("[Reset Password] Missing Supabase env vars:", {
            hasUrl: !!supabaseUrl,
            hasAnonKey: !!anonKey,
        });
        return {
            ok: false,
            error: "Server configuration error. Please contact support.",
            status: 500,
        };
    }

    if (!serviceRoleKey) {
        console.error("[Reset Password] Missing SUPABASE_SERVICE_ROLE_KEY");
        return {
            ok: false,
            error: "Server configuration error. Please contact support.",
            status: 500,
        };
    }

    return { ok: true };
}

export async function POST(request: NextRequest) {
    try {
        // Validate environment variables first
        const envCheck = validateEnv();
        if (!envCheck.ok) {
            return NextResponse.json({ error: envCheck.error }, { status: envCheck.status });
        }

        const body = await request.json().catch(() => ({}));
        const { resetToken, password, confirmPassword } = body;

        // Strict input validation
        if (!resetToken || typeof resetToken !== "string" || !resetToken.trim()) {
            return NextResponse.json(
                { error: "Reset token is required and must be a valid string" },
                { status: 400 }
            );
        }

        if (!password || typeof password !== "string") {
            return NextResponse.json({ error: "Password is required" }, { status: 400 });
        }

        if (!confirmPassword || typeof confirmPassword !== "string") {
            return NextResponse.json({ error: "Password confirmation is required" }, { status: 400 });
        }

        // Validate password match
        if (password !== confirmPassword) {
            return NextResponse.json({ error: "Passwords do not match" }, { status: 400 });
        }

        // Validate password strength
        if (password.length < 8) {
            return NextResponse.json({ error: "Password must be at least 8 characters long" }, { status: 400 });
        }

        const supabase = createBrowserClient();

        // Fetch the reset token
        const { data: tokenData, error: tokenError } = await supabase
            .from("password_reset_tokens")
            .select("*")
            .eq("id", resetToken.trim())
            .eq("used", false)
            .single();

        if (tokenError) {
            console.error("[Reset Password] Token lookup error:", {
                message: tokenError.message,
                code: tokenError.code,
                details: tokenError.details,
            });
            return NextResponse.json({ error: "Invalid or expired reset token" }, { status: 400 });
        }

        if (!tokenData) {
            console.error("[Reset Password] Token not found:", resetToken);
            return NextResponse.json({ error: "Invalid or expired reset token" }, { status: 400 });
        }

        // Check if token has expired
        const expiresAt = new Date(tokenData.expires_at);
        if (expiresAt < new Date()) {
            console.error("[Reset Password] Token expired:", {
                tokenId: tokenData.id,
                expiresAt: tokenData.expires_at,
                now: new Date().toISOString(),
            });
            await supabase.from("password_reset_tokens").delete().eq("id", tokenData.id);
            return NextResponse.json({ error: "Reset token has expired. Please start over." }, { status: 400 });
        }

        // Get user by email
        const { data: userData, error: userError } = await supabase
            .from("users")
            .select("id")
            .eq("email", tokenData.email)
            .single();

        if (userError) {
            console.error("[Reset Password] User lookup error:", {
                message: userError.message,
                code: userError.code,
                email: tokenData.email,
            });
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        if (!userData) {
            console.error("[Reset Password] User not found for email:", tokenData.email);
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Update password using admin client
        let adminClient;
        try {
            adminClient = createAdminClient();
        } catch (adminError) {
            console.error("[Reset Password] Failed to create admin client:", {
                error: adminError instanceof Error ? adminError.message : String(adminError),
                stack: adminError instanceof Error ? adminError.stack : undefined,
            });
            return NextResponse.json(
                { error: "Server configuration error. Please contact support." },
                { status: 500 }
            );
        }

        const { error: updateError } = await adminClient.auth.admin.updateUserById(userData.id, { password });

        if (updateError) {
            console.error("[Reset Password] Failed to update password:", {
                message: updateError.message,
                status: updateError.status,
                userId: userData.id,
            });
            return NextResponse.json({ error: "Failed to update password. Please try again." }, { status: 500 });
        }

        // Mark token as used
        const { error: markUsedError } = await supabase
            .from("password_reset_tokens")
            .update({ used: true })
            .eq("id", tokenData.id);

        if (markUsedError) {
            console.warn("[Reset Password] Failed to mark token as used (non-critical):", {
                message: markUsedError.message,
                tokenId: tokenData.id,
            });
            // Don't fail the request if this fails, password was already updated
        }

        return NextResponse.json({
            success: true,
            message: "Password reset successfully. You can now login with your new password.",
        });
    } catch (error) {
        console.error("[Reset Password] Unexpected error:", {
            error: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
        });
        return NextResponse.json(
            { error: "An unexpected error occurred. Please try again later." },
            { status: 500 }
        );
    }
}
