/**
 * Forgot Password API Route
 *
 * Generates and sends OTP for password reset
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { sendPasswordResetOTP } from "@glanz/email";

// Generate a 6-digit OTP
function generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { email } = body;

        if (!email) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
        }

        const supabase = createAdminClient();

        // Check if user exists
        const { data: userData, error: userError } = await supabase
            .from("users")
            .select("id, email, role")
            .eq("email", email.toLowerCase())
            .single();

        // If user doesn't exist, return success for security (prevents enumeration)
        if (userError || !userData) {
            return NextResponse.json({
                success: true,
                message: "If an account with this email exists, you will receive an OTP shortly.",
            });
        }

        // If user exists but is not a vendor, return a specific clinical error
        if (userData.role !== "vendor") {
            return NextResponse.json(
                { error: "Access denied. This account does not have vendor privileges." },
                { status: 403 }
            );
        }

        // Generate OTP
        const otp = generateOTP();

        // Set expiry to 10 minutes from now
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

        // Delete any existing tokens for this email
        await supabase.from("password_reset_tokens").delete().eq("email", email.toLowerCase());

        // Store OTP in database
        const { error: insertError } = await supabase.from("password_reset_tokens").insert({
            email: email.toLowerCase(),
            token: otp,
            expires_at: expiresAt,
            used: false,
        });

        if (insertError) {
            console.error("Failed to store OTP:", insertError);
            return NextResponse.json({ error: "Failed to generate OTP. Please try again." }, { status: 500 });
        }

        // Send OTP via email using Gmail SMTP

        try {
            const emailResult = await sendPasswordResetOTP(email, otp, "Vendor Portal");


            if (!emailResult.success) {
                console.error("[VendorForgotPasswordAPI] Failed to send email:", emailResult.error);
                // Clean up the token if email fails
                await supabase.from("password_reset_tokens").delete().eq("email", email.toLowerCase());

                return NextResponse.json({ error: "Failed to send OTP email: " + (emailResult.error || "Unknown error") }, { status: 500 });
            }
        } catch (emailErr) {
            console.error("[VendorForgotPasswordAPI] Unexpected error in sendPasswordResetOTP:", emailErr);
            await supabase.from("password_reset_tokens").delete().eq("email", email.toLowerCase());
            return NextResponse.json({ error: "An error occurred while sending the email." }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: "OTP sent successfully if account exists. Please check your email.",
        });
    } catch (error) {
        console.error("Forgot password error:", error);
        return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
    }
}
