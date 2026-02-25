/**
 * Reset Password API Route
 *
 * Updates user password after OTP verification
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

export async function POST(request: NextRequest) {
    try {
        const supabase = createAdminClient();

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

        // Fetch the reset token

        const { data: tokenData, error: tokenError } = await supabase
            .from("password_reset_tokens")
            .select("*")
            .eq("id", resetToken.trim())
            .eq("used", false)
            .single();

        if (tokenError || !tokenData) {
            console.error(`[VendorResetPasswordAPI] Token lookup error for ${resetToken}:`, tokenError || "No data");
            return NextResponse.json({ error: "Invalid or expired reset token" }, { status: 400 });
        }



        // Check if token has expired
        const expiresAt = new Date(tokenData.expires_at);
        if (expiresAt < new Date()) {
            console.error("[VendorResetPasswordAPI] Token expired:", {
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
            .select("id, email")
            .eq("email", tokenData.email.toLowerCase())
            .single();

        if (userError || !userData) {
            console.error(`[VendorResetPasswordAPI] User lookup error for ${tokenData.email}:`, userError || "User not found");
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }



        // Update password using admin client
        const { error: updateError } = await supabase.auth.admin.updateUserById(userData.id, { password });

        if (updateError) {
            console.error("[VendorResetPasswordAPI] Failed to update password:", {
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
            console.warn("[VendorResetPasswordAPI] Failed to mark token as used (non-critical):", {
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
        console.error("[VendorResetPasswordAPI] Unexpected error:", {
            error: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
        });
        return NextResponse.json(
            { error: "An unexpected error occurred. Please try again later." },
            { status: 500 }
        );
    }
}
