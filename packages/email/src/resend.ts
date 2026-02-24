/**
 * Gmail SMTP Email Client
 *
 * Uses nodemailer to send emails via Gmail SMTP
 */

import nodemailer from "nodemailer";
import { getPasswordResetEmailHtml, getPasswordResetEmailText } from "./templates/password-reset";
import {
    getOrderCreatedEmailHtml,
    getOrderCreatedEmailText,
    getOrderStatusUpdateEmailHtml,
    getOrderStatusUpdateEmailText,
    type OrderEmailData,
} from "./templates/order-notifications";

// Lazy-initialized nodemailer transporter
let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
    if (!transporter) {
        const gmailUser = process.env.GMAIL_USER || "rentorent2025@gmail.com";
        const gmailAppPassword = process.env.GMAIL_APP_PASSWORD || "hmeifdekknmytezq";

        console.log(`[EmailService] Configuring Gmail SMTP transporter`);
        console.log(`[EmailService] Gmail User: ${gmailUser}`);
        console.log(`[EmailService] App Password configured: ${gmailAppPassword ? "YES (" + gmailAppPassword.length + " chars)" : "NO"}`);

        transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: gmailUser,
                pass: gmailAppPassword,
            },
        });
    }
    return transporter;
}

// Default sender email - Gmail requires the "from" to match the authenticated user
const DEFAULT_FROM = process.env.GMAIL_FROM_EMAIL || process.env.GMAIL_USER || "rentorent2025@gmail.com";

export interface SendEmailOptions {
    to: string;
    subject: string;
    html: string;
    text?: string;
    from?: string;
}

/**
 * Send an email using Gmail SMTP
 */
export async function sendEmail(options: SendEmailOptions) {
    const { to, subject, html, text, from = DEFAULT_FROM } = options;

    try {
        const mailTransporter = getTransporter();

        console.log(`[EmailService] ===== SENDING EMAIL =====`);
        console.log(`[EmailService] To: ${to}`);
        console.log(`[EmailService] Subject: ${subject}`);
        console.log(`[EmailService] From: ${from}`);

        const mailOptions = {
            from,
            to,
            subject,
            html,
            text: text || html.replace(/<[^>]*>/g, ""),
        };

        const info = await mailTransporter.sendMail(mailOptions);

        console.log(`[EmailService] ✅ Email sent successfully!`);
        console.log(`[EmailService] MessageID: ${info.messageId}`);
        console.log(`[EmailService] Response: ${info.response}`);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error("[EmailService] ❌ FAILED to send email!");
        console.error("[EmailService] Error:", error);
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
    const subject = "Reset Your Password - Glanz Costumes";
    const html = getPasswordResetEmailHtml(otp);
    const text = getPasswordResetEmailText(otp);

    return sendEmail({
        to: email,
        subject,
        html,
        text,
    });
}

/**
 * Send order confirmation email
 */
export async function sendOrderConfirmationEmail(data: OrderEmailData) {
    const subject = `Order Confirmed - ${data.orderNumber} - Glanz Costumes`;
    const html = getOrderCreatedEmailHtml(data);
    const text = getOrderCreatedEmailText(data);

    return sendEmail({
        to: data.customerEmail,
        subject,
        html,
        text,
    });
}

/**
 * Send order status update email
 */
export async function sendOrderStatusUpdateEmail(
    data: OrderEmailData,
    status: string
) {
    const statusMessages: Record<string, string> = {
        confirmed: "Order Confirmed",
        processing: "Order Processing",
        shipped: "Order Shipped",
        delivered: "Order Delivered",
        cancelled: "Order Cancelled",
        returned: "Order Returned",
        refunded: "Order Refunded",
    };

    const statusMessage = statusMessages[status.toLowerCase()] || "Order Status Updated";
    const subject = `${statusMessage} - ${data.orderNumber} - Glanz Costumes`;
    const html = getOrderStatusUpdateEmailHtml(data, status, statusMessage);
    const text = getOrderStatusUpdateEmailText(data, status, statusMessage);

    return sendEmail({
        to: data.customerEmail,
        subject,
        html,
        text,
    });
}
