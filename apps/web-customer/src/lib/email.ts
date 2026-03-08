/**
 * Gmail SMTP Email Client for Web Customer
 *
 * Uses nodemailer to send emails via Gmail SMTP
 * Replaces the previous Resend SDK implementation
 */

import nodemailer from "nodemailer";

// Lazy-initialized nodemailer transporter
let _transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
    if (!_transporter) {
        const gmailUser = process.env.GMAIL_USER || "basechemical21@gmail.com";
        const gmailAppPassword = process.env.GMAIL_APP_PASSWORD || "bvarngsdckwztxbe";

        console.log(`[EmailService-Customer] Configuring Gmail SMTP transporter`);
        console.log(`[EmailService-Customer] Gmail User: ${gmailUser}`);

        _transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: gmailUser,
                pass: gmailAppPassword,
            },
        });
    }
    return _transporter;
}

const DEFAULT_FROM = process.env.GMAIL_FROM_EMAIL || process.env.GMAIL_USER || "basechemical21@gmail.com";

export interface OrderItem {
    product_name: string;
    variant_name?: string | null;
    quantity: number;
    unit_price: number;
    product_image_url?: string | null;
}

export interface OrderAddress {
    full_name: string;
    address_line1: string;
    address_line2?: string | null;
    city: string;
    state: string;
    pincode: string;
    phone: string;
}

export type OrderEmailStatus = "placed" | "confirmed" | "shipped" | "delivered" | "cancelled" | "failed";

export async function sendOrderEmail(
    email: string,
    orderNumber: string,
    totalAmount: number,
    items: OrderItem[],
    shippingAddress: OrderAddress,
    status: OrderEmailStatus,
    shippingAmount?: number,
    trackingNumber?: string,
) {
    // Brand Colors
    const primaryColor = "#2563eb";
    const backgroundColor = "#eef1fb";
    const cardColor = "#ffffff";
    const textColor = "#171717";
    const subtleTextColor = "#6b7280";
    const borderColor = "#e5e7eb";

    const config = {
        placed: {
            subject: `Order Placed - ${orderNumber}`,
            title: "Order Placed",
            message: "Thank you for your purchase! We've received your order and are getting it ready.",
        },
        confirmed: {
            subject: `Order Confirmed - ${orderNumber}`,
            title: "Order Confirmed",
            message: "Great news! Your order has been confirmed and is being processed.",
        },
        shipped: {
            subject: `Order Shipped - ${orderNumber}`,
            title: "Order Shipped",
            message: "Exciting news! Your order is on its way to you.",
        },
        delivered: {
            subject: `Order Delivered - ${orderNumber}`,
            title: "Order Delivered",
            message: "Your order has been delivered. We hope you love it!",
        },
        cancelled: {
            subject: `Order Cancelled - ${orderNumber}`,
            title: "Order Cancelled",
            message: "Your order has been cancelled as requested.",
        },
        failed: {
            subject: `Payment Issue - ${orderNumber}`,
            title: "Payment Failed",
            message: "We encountered an issue with your payment. Please try again to secure your order.",
        },
    };

    const { subject, title, message } = config[status];

    // Format Date
    const date = new Date().toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    try {
        const transporter = getTransporter();
        const htmlContent = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${title}</title>
            <style>
                body {
                    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                    background-color: ${backgroundColor};
                    color: ${textColor};
                    margin: 0;
                    padding: 0;
                    -webkit-font-smoothing: antialiased;
                    line-height: 1.6;
                }
                .wrapper {
                    width: 100%;
                    background-color: ${backgroundColor};
                    padding: 40px 0;
                }
                .container {
                    max-width: 600px;
                    margin: 0 auto;
                    background-color: ${cardColor};
                    border-radius: 12px;
                    overflow: hidden;
                    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
                }
                .header {
                    background-color: ${cardColor};
                    padding: 30px 40px;
                    text-align: center;
                    border-bottom: 1px solid ${borderColor};
                }
                .brand-name {
                    font-family: "Playfair Display", Georgia, serif;
                    font-size: 24px;
                    font-weight: bold;
                    color: ${primaryColor};
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    margin: 0;
                }
                .content {
                    padding: 40px;
                }
                .status-badge {
                    display: inline-block;
                    background-color: ${backgroundColor};
                    color: ${primaryColor};
                    padding: 8px 16px;
                    border-radius: 50px;
                    font-size: 14px;
                    font-weight: 600;
                    margin-bottom: 20px;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .greeting {
                    font-size: 20px;
                    font-weight: 600;
                    margin-bottom: 16px;
                    color: ${primaryColor};
                }
                .message {
                    color: ${subtleTextColor};
                    margin-bottom: 30px;
                    font-size: 16px;
                }
                .section-title {
                    font-size: 14px;
                    text-transform: uppercase;
                    color: ${subtleTextColor};
                    font-weight: 600;
                    letter-spacing: 0.5px;
                    margin-bottom: 10px;
                    margin-top: 30px;
                    border-bottom: 1px solid ${borderColor};
                    padding-bottom: 5px;
                }
                .order-meta {
                    display: table;
                    width: 100%;
                    margin-bottom: 20px;
                }
                .meta-item {
                    display: table-cell;
                    padding-bottom: 10px;
                    vertical-align: top;
                }
                .meta-label {
                    font-size: 12px;
                    color: ${subtleTextColor};
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    display: block;
                    margin-bottom: 4px;
                }
                .meta-value {
                    font-size: 14px;
                    font-weight: 500;
                    color: ${textColor};
                }
                .items-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 10px;
                }
                .item-row td {
                    padding: 16px 0;
                    border-bottom: 1px solid ${borderColor};
                    vertical-align: middle;
                }
                .item-image {
                    width: 60px;
                    height: 60px;
                    object-fit: cover;
                    border-radius: 8px;
                    background-color: #f3f4f6;
                }
                .item-info {
                    padding-left: 16px;
                }
                .item-name {
                    font-weight: 600;
                    display: block;
                    font-size: 14px;
                    margin-bottom: 4px;
                }
                .item-variant {
                    color: ${subtleTextColor};
                    font-size: 12px;
                }
                .item-price {
                    text-align: right;
                    font-weight: 600;
                    white-space: nowrap;
                    font-size: 14px;
                }
                .totals {
                    margin-top: 20px;
                    border-top: 2px solid ${borderColor};
                    padding-top: 20px;
                }
                .total-row {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 8px;
                    font-size: 14px;
                }
                .total-label {
                    color: ${subtleTextColor};
                }
                .total-value {
                    font-weight: 500;
                }
                .final-total {
                    font-size: 18px;
                    font-weight: 700;
                    color: ${primaryColor};
                    margin-top: 12px;
                }
                .footer {
                    background-color: #f9fafb;
                    padding: 30px;
                    text-align: center;
                    font-size: 12px;
                    color: ${subtleTextColor};
                    border-top: 1px solid ${borderColor};
                }
                .copyright {
                    margin-top: 20px;
                }
                @media only screen and (max-width: 600px) {
                    .container {
                        border-radius: 0;
                        width: 100% !important;
                    }
                    .wrapper {
                        padding: 0;
                    }
                    .content {
                        padding: 24px;
                    }
                }
            </style>
        </head>
        <body>
            <div class="wrapper">
                <div class="container">
                    <div class="header">
                        <div class="brand-name">Glanz Costumes</div>
                    </div>
                    
                    <div class="content">
                        <div style="text-align: center;">
                            <div class="status-badge">${title}</div>
                            <h2 class="greeting">Hello, ${shippingAddress.full_name}</h2>
                            <p class="message">${message}</p>
                        </div>

                        <div class="order-meta">
                            <div class="meta-item" style="width: 50%;">
                                <span class="meta-label">Order Number</span>
                                <div class="meta-value">#${orderNumber}</div>
                            </div>
                            <div class="meta-item" style="width: 50%;">
                                <span class="meta-label">Date</span>
                                <div class="meta-value">${date}</div>
                            </div>
                        </div>

                        ${
                            trackingNumber
                                ? `
                        <div style="margin-bottom: 24px; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px; border-radius: 8px;">
                            <span class="meta-label" style="color: #166534;">Tracking Number</span>
                            <div class="meta-value" style="color: #15803d;">${trackingNumber}</div>
                        </div>`
                                : ""
                        }

                        <div class="section-title">Shipping Address</div>
                        <address style="font-style: normal; color: ${subtleTextColor}; font-size: 14px; line-height: 1.5;">
                            <strong style="color: ${textColor};">${shippingAddress.full_name}</strong><br>
                            ${shippingAddress.address_line1}<br>
                            ${shippingAddress.address_line2 ? shippingAddress.address_line2 + "<br>" : ""}
                            ${shippingAddress.city}, ${shippingAddress.state} - ${shippingAddress.pincode}<br>
                            Phone: ${shippingAddress.phone}
                        </address>

                        <div class="section-title">Order Summary</div>
                        <table class="items-table">
                            ${items
                                .map(
                                    (item) => `
                                <tr class="item-row">
                                    <td width="70">
                                        ${
                                            item.product_image_url
                                                ? `<img src="${item.product_image_url}" class="item-image" alt="${item.product_name}">`
                                                : `<div class="item-image" style="background: #e5e7eb; display: flex; align-items: center; justify-content: center; color: #9ca3af; font-size: 20px;">?</div>`
                                        }
                                    </td>
                                    <td class="item-info">
                                        <span class="item-name">${item.product_name}</span>
                                        ${item.variant_name ? `<span class="item-variant">${item.variant_name}</span>` : ""}
                                        <div style="margin-top: 4px; font-size: 12px; color: ${subtleTextColor};">Qty: ${item.quantity}</div>
                                    </td>
                                    <td class="item-price">₹${(item.unit_price * item.quantity).toLocaleString("en-IN")}</td>
                                </tr>
                            `,
                                )
                                .join("")}
                        </table>

                        <div class="totals">
                            <div class="total-row">
                                <span class="total-label">Subtotal</span>
                                <span class="total-value">₹${(totalAmount - (shippingAmount || 0)).toLocaleString("en-IN")}</span>
                            </div>
                            ${
                                shippingAmount
                                    ? `
                            <div class="total-row">
                                <span class="total-label">Shipping</span>
                                <span class="total-value">₹${shippingAmount.toLocaleString("en-IN")}</span>
                            </div>`
                                    : ""
                            }
                            <div class="total-row final-total" style="border-top: 1px dashed ${borderColor}; padding-top: 10px; margin-top: 10px;">
                                <span>Total</span>
                                <span>₹${totalAmount.toLocaleString("en-IN")}</span>
                            </div>
                        </div>
                    </div>

                    <div class="footer">
                        <p>If you have any questions, simply reply to this email or contact us at <a href="mailto:support@glanzcostumes.com" style="color: ${primaryColor}; text-decoration: none;">support@glanzcostumes.com</a></p>
                        <div class="copyright">
                            &copy; ${new Date().getFullYear()} Glanz Costumes. All rights reserved.
                        </div>
                    </div>
                </div>
            </div>
        </body>
        </html>
      `;

        const info = await transporter.sendMail({
            from: `Glanz Costumes <${DEFAULT_FROM}>`,
            to: email,
            subject: subject,
            html: htmlContent,
            text: htmlContent.replace(/<[^>]*>/g, ""),
        });

        console.log("[EmailService-Customer] ✅ Order email sent successfully:", info.messageId);
    } catch (err) {
        console.error("[EmailService-Customer] ❌ Failed to send order email:", err);
    }
}
