/**
 * Reset Password API Route
 *
 * Updates user password after OTP verification
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { resetToken, password, confirmPassword } = body;

        if (!resetToken || !password || !confirmPassword) {
            return NextResponse.json({ error: "Reset token and password are required" }, { status: 400 });
        }

        // Validate password match
        if (password !== confirmPassword) {
            return NextResponse.json({ error: "Passwords do not match" }, { status: 400 });
        }

        // Validate password strength
        if (password.length < 8) {
            return NextResponse.json({ error: "Password must be at least 8 characters long" }, { status: 400 });
        }

        const supabase = createAdminClient();

        // Fetch the reset token

        const { data: tokenData, error: tokenError } = await supabase
            .from("password_reset_tokens")
            .select("*")
            .eq("id", resetToken)
            .eq("used", false)
            .single();

        if (tokenError || !tokenData) {
            console.error(`[ResetPasswordAPI] Token error or not found:`, tokenError || "No data");
            return NextResponse.json({ error: "Invalid or expired reset token" }, { status: 400 });
        }



        // Check if token has expired
        const expiresAt = new Date(tokenData.expires_at);
        if (expiresAt < new Date()) {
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
            console.error(`[ResetPasswordAPI] User lookup failed for ${tokenData.email}:`, userError || "User not found in 'users' table");
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }



        // Update password using admin client
        const { error: updateError } = await supabase.auth.admin.updateUserById(userData.id, { password });

        if (updateError) {
            console.error("Failed to update password:", updateError);
            return NextResponse.json({ error: "Failed to update password. Please try again." }, { status: 500 });
        }

        // Mark token as used
        await supabase.from("password_reset_tokens").update({ used: true }).eq("id", tokenData.id);

        return NextResponse.json({
            success: true,
            message: "Password reset successfully. You can now login with your new password.",
        });
    } catch (error) {
        console.error("Reset password error:", error);
        return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
    }
}
