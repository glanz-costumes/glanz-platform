/**
 * Resend Email Client
 *
 * Initializes and exports the Resend client for sending emails
 */

import { Resend } from "resend";
import { getPasswordResetEmailHtml, getPasswordResetEmailText } from "./templates/password-reset";

// Initialize Resend client
const resend = new Resend(process.env.RESEND_API_KEY);

// Default sender email (update this to your verified domain)
const DEFAULT_FROM = process.env.RESEND_FROM_EMAIL || "Glanz <noreply@glanz.com>";

export interface SendEmailOptions {
    to: string;
    subject: string;
    html: string;
    text?: string;
    from?: string;
}

/**
 * Send an email using Resend
 */
export async function sendEmail(options: SendEmailOptions) {
    const { to, subject, html, text, from = DEFAULT_FROM } = options;

    try {
        const { data, error } = await resend.emails.send({
            from,
            to,
            subject,
            html,
            text,
        });

        if (error) {
            console.error("Failed to send email:", error);
            return { success: false, error: error.message };
        }

        return { success: true, messageId: data?.id };
    } catch (error) {
        console.error("Email sending error:", error);
        return {
            success: false,
            error: error instanceof Error ? error.message : "Failed to send email",
        };
    }
}

/**
 * Send password reset OTP email
 */
export async function sendPasswordResetOTP(email: string, otp: string) {
    const subject = "Reset Your Password - Glanz Vendor Portal";
    const html = getPasswordResetEmailHtml(otp);
    const text = getPasswordResetEmailText(otp);

    return sendEmail({
        to: email,
        subject,
        html,
        text,
    });
}
