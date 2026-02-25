/**
 * Order Notification Email Templates
 */

export interface OrderEmailData {
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    orderDate: string;
    totalAmount: number;
    items: Array<{
        productName: string;
        variantName?: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
    }>;
    shippingAddress: {
        fullName: string;
        phone: string;
        addressLine1: string;
        addressLine2?: string;
        landmark?: string;
        city: string;
        state: string;
        pincode: string;
        country: string;
    };
    paymentMethod?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    courierPartner?: string;
    awbId?: string;
    estimatedDeliveryDate?: string;
}

/**
 * Format currency for display
 */
function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

/**
 * Order Created Email - HTML
 */
export function getOrderCreatedEmailHtml(data: OrderEmailData): string {
    const itemsHtml = data.items
        .map(
            (item) => `
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
                <strong>${item.productName}${item.variantName ? ` - ${item.variantName}` : ""}</strong>
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${item.quantity}</td>
            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">${formatCurrency(item.unitPrice)}</td>
            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;"><strong>${formatCurrency(item.totalPrice)}</strong></td>
        </tr>
    `
        )
        .join("");

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Order Confirmation - Glanz Ecommerce</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
    <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
            <td style="padding: 40px 20px;">
                <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="padding: 40px 40px 20px; text-align: center; background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); border-radius: 8px 8px 0 0;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">Order Confirmed!</h1>
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px;">
                            <p style="margin: 0 0 20px; color: #374151; font-size: 16px; line-height: 1.6;">
                                Hello <strong>${data.customerName || "Customer"}</strong>,
                            </p>
                            
                            <p style="margin: 0 0 30px; color: #374151; font-size: 16px; line-height: 1.6;">
                                Thank you for your order! We've received your order and are preparing it for shipment.
                            </p>
                            
                            <!-- Order Details -->
                            <div style="background-color: #f9fafb; border-radius: 8px; padding: 24px; margin-bottom: 30px;">
                                <h2 style="margin: 0 0 20px; color: #111827; font-size: 20px; font-weight: 600;">Order Details</h2>
                                <table style="width: 100%; border-collapse: collapse;">
                                    <tr>
                                        <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Order Number:</td>
                                        <td style="padding: 8px 0; text-align: right; color: #111827; font-size: 14px; font-weight: 600;">${data.orderNumber}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Order Date:</td>
                                        <td style="padding: 8px 0; text-align: right; color: #111827; font-size: 14px;">${data.orderDate}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Payment Method:</td>
                                        <td style="padding: 8px 0; text-align: right; color: #111827; font-size: 14px;">${data.paymentMethod || "Cash on Delivery"}</td>
                                    </tr>
                                </table>
                            </div>
                            
                            <!-- Order Items -->
                            <h2 style="margin: 0 0 20px; color: #111827; font-size: 20px; font-weight: 600;">Order Items</h2>
                            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
                                <thead>
                                    <tr style="background-color: #f9fafb;">
                                        <th style="padding: 12px; text-align: left; color: #6b7280; font-size: 14px; font-weight: 600; border-bottom: 2px solid #e5e7eb;">Product</th>
                                        <th style="padding: 12px; text-align: center; color: #6b7280; font-size: 14px; font-weight: 600; border-bottom: 2px solid #e5e7eb;">Qty</th>
                                        <th style="padding: 12px; text-align: right; color: #6b7280; font-size: 14px; font-weight: 600; border-bottom: 2px solid #e5e7eb;">Price</th>
                                        <th style="padding: 12px; text-align: right; color: #6b7280; font-size: 14px; font-weight: 600; border-bottom: 2px solid #e5e7eb;">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${itemsHtml}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colspan="3" style="padding: 20px 12px 12px; text-align: right; color: #111827; font-size: 16px; font-weight: 600; border-top: 2px solid #e5e7eb;">Total Amount:</td>
                                        <td style="padding: 20px 12px 12px; text-align: right; color: #2563eb; font-size: 18px; font-weight: 700; border-top: 2px solid #e5e7eb;">${formatCurrency(data.totalAmount)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                            
                            <!-- Shipping Address -->
                            <div style="background-color: #f9fafb; border-radius: 8px; padding: 24px; margin-bottom: 30px;">
                                <h2 style="margin: 0 0 16px; color: #111827; font-size: 18px; font-weight: 600;">Shipping Address</h2>
                                <p style="margin: 0; color: #374151; font-size: 14px; line-height: 1.8;">
                                    ${data.shippingAddress.fullName}<br>
                                    ${data.shippingAddress.addressLine1}<br>
                                    ${data.shippingAddress.addressLine2 ? `${data.shippingAddress.addressLine2}<br>` : ""}
                                    ${data.shippingAddress.landmark ? `${data.shippingAddress.landmark}<br>` : ""}
                                    ${data.shippingAddress.city}, ${data.shippingAddress.state} ${data.shippingAddress.pincode}<br>
                                    ${data.shippingAddress.country}<br>
                                    <strong>Phone:</strong> ${data.shippingAddress.phone}
                                </p>
                            </div>
                            
                            <p style="margin: 30px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
                                We'll send you another email when your order ships. If you have any questions, please contact us.
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 30px 40px; text-align: center; background-color: #f9fafb; border-radius: 0 0 8px 8px; border-top: 1px solid #e5e7eb;">
                            <p style="margin: 0 0 10px; color: #6b7280; font-size: 14px;">
                                Thank you for shopping with <strong style="color: #2563eb;">Glanz Ecommerce</strong>!
                            </p>
                            <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                                © ${new Date().getFullYear()} Glanz Ecommerce. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
}

/**
 * Order Created Email - Plain Text
 */
export function getOrderCreatedEmailText(data: OrderEmailData): string {
    const itemsText = data.items
        .map(
            (item) =>
                `- ${item.productName}${item.variantName ? ` - ${item.variantName}` : ""} (Qty: ${item.quantity}) - ${formatCurrency(item.totalPrice)}`
        )
        .join("\n");

    return `
Order Confirmed - Glanz Ecommerce

Hello ${data.customerName || "Customer"},

Thank you for your order! We've received your order and are preparing it for shipment.

ORDER DETAILS:
Order Number: ${data.orderNumber}
Order Date: ${data.orderDate}
Payment Method: ${data.paymentMethod || "Cash on Delivery"}

ORDER ITEMS:
${itemsText}

Total Amount: ${formatCurrency(data.totalAmount)}

SHIPPING ADDRESS:
${data.shippingAddress.fullName}
${data.shippingAddress.addressLine1}
${data.shippingAddress.addressLine2 ? `${data.shippingAddress.addressLine2}\n` : ""}${data.shippingAddress.landmark ? `${data.shippingAddress.landmark}\n` : ""}${data.shippingAddress.city}, ${data.shippingAddress.state} ${data.shippingAddress.pincode}
${data.shippingAddress.country}
Phone: ${data.shippingAddress.phone}

We'll send you another email when your order ships. If you have any questions, please contact us.

Thank you for shopping with Glanz Ecommerce!

© ${new Date().getFullYear()} Glanz Ecommerce. All rights reserved.
    `.trim();
}

/**
 * Order Status Update Email - HTML
 */
export function getOrderStatusUpdateEmailHtml(data: OrderEmailData, status: string, statusMessage: string): string {
    const statusColors: Record<string, string> = {
        confirmed: "#10b981",
        processing: "#3b82f6",
        shipped: "#8b5cf6",
        delivered: "#059669",
        cancelled: "#ef4444",
    };

    const statusColor = statusColors[status.toLowerCase()] || "#6b7280";

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Order Update - Glanz Ecommerce</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
    <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
            <td style="padding: 40px 20px;">
                <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="padding: 40px 40px 20px; text-align: center; background: linear-gradient(135deg, ${statusColor} 0%, ${statusColor}dd 100%); border-radius: 8px 8px 0 0;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">${statusMessage}</h1>
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px;">
                            <p style="margin: 0 0 20px; color: #374151; font-size: 16px; line-height: 1.6;">
                                Hello <strong>${data.customerName || "Customer"}</strong>,
                            </p>
                            
                            <p style="margin: 0 0 30px; color: #374151; font-size: 16px; line-height: 1.6;">
                                Your order <strong>${data.orderNumber}</strong> status has been updated.
                            </p>
                            
                            <!-- Order Status -->
                            <div style="background-color: #f9fafb; border-left: 4px solid ${statusColor}; border-radius: 8px; padding: 24px; margin-bottom: 30px;">
                                <h2 style="margin: 0 0 12px; color: #111827; font-size: 20px; font-weight: 600;">Order Status</h2>
                                <p style="margin: 0 0 16px; color: #374151; font-size: 16px;">
                                    <strong style="color: ${statusColor}; text-transform: uppercase;">${status}</strong>
                                </p>
                                ${data.courierPartner ? `<p style="margin: 0 0 8px; color: #6b7280; font-size: 14px;"><strong>Courier:</strong> ${data.courierPartner}</p>` : ""}
                                ${data.awbId ? `<p style="margin: 0 0 8px; color: #6b7280; font-size: 14px;"><strong>AWB ID:</strong> ${data.awbId}</p>` : ""}
                                ${data.trackingNumber ? `<p style="margin: 0 0 8px; color: #6b7280; font-size: 14px;"><strong>Tracking Number:</strong> ${data.trackingNumber}</p>` : ""}
                                ${data.trackingUrl ? `<p style="margin: 0 0 8px; color: #6b7280; font-size: 14px;"><strong>Tracking URL:</strong> <a href="${data.trackingUrl}" style="color: ${statusColor}; text-decoration: none;">${data.trackingUrl}</a></p>` : ""}
                                ${data.estimatedDeliveryDate ? `<p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>Estimated Delivery:</strong> ${data.estimatedDeliveryDate}</p>` : ""}
                            </div>
                            
                            <p style="margin: 30px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
                                If you have any questions, please contact us.
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 30px 40px; text-align: center; background-color: #f9fafb; border-radius: 0 0 8px 8px; border-top: 1px solid #e5e7eb;">
                            <p style="margin: 0 0 10px; color: #6b7280; font-size: 14px;">
                                Thank you for shopping with <strong style="color: #2563eb;">Glanz Ecommerce</strong>!
                            </p>
                            <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                                © ${new Date().getFullYear()} Glanz Ecommerce. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
}

/**
 * Order Status Update Email - Plain Text
 */
export function getOrderStatusUpdateEmailText(data: OrderEmailData, status: string, statusMessage: string): string {
    return `
${statusMessage} - Glanz Ecommerce

Hello ${data.customerName || "Customer"},

Your order ${data.orderNumber} status has been updated.

ORDER STATUS: ${status.toUpperCase()}
${data.courierPartner ? `Courier: ${data.courierPartner}\n` : ""}${data.awbId ? `AWB ID: ${data.awbId}\n` : ""}${data.trackingNumber ? `Tracking Number: ${data.trackingNumber}\n` : ""}${data.trackingUrl ? `Tracking URL: ${data.trackingUrl}\n` : ""}${data.estimatedDeliveryDate ? `Estimated Delivery: ${data.estimatedDeliveryDate}\n` : ""}

If you have any questions, please contact us.

Thank you for shopping with Glanz Ecommerce!

© ${new Date().getFullYear()} Glanz Ecommerce. All rights reserved.
    `.trim();
}
