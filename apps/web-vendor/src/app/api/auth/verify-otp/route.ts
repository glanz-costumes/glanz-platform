/**
 * Verify OTP API Route
 *
 * Validates the OTP and returns a reset token
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { email, otp } = body;

        if (!email || !otp) {
            return NextResponse.json({ error: "Email and OTP are required" }, { status: 400 });
        }

        const supabase = createAdminClient();

        // Fetch the token from database

        const { data: tokenData, error: tokenError } = await supabase
            .from("password_reset_tokens")
            .select("*")
            .eq("email", email.toLowerCase())
            .eq("token", otp)
            .eq("used", false)
            .single();

        if (tokenError || !tokenData) {
            console.error(`[VendorVerifyOtpAPI] Invalid OTP or token lookup failed for ${email}:`, tokenError || "No matching token found");
            return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 });
        }



        // Check if token has expired
        const expiresAt = new Date(tokenData.expires_at);
        if (expiresAt < new Date()) {
            // Delete expired token
            await supabase.from("password_reset_tokens").delete().eq("id", tokenData.id);

            return NextResponse.json({ error: "OTP has expired. Please request a new one." }, { status: 400 });
        }

        // Return success with the token ID for the reset step
        return NextResponse.json({
            success: true,
            message: "OTP verified successfully",
            resetToken: tokenData.id, // Use token ID as reset token
        });
    } catch (error) {
        console.error("Verify OTP error:", error);
        return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
    }
}
