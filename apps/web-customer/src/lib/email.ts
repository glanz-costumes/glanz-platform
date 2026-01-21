import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY!);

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
    if (!process.env.RESEND_API_KEY) {
        console.warn("RESEND_API_KEY is not set. Skipping email.");
        return;
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

    const config = {
        placed: {
            subject: `Order Placed #${orderNumber}`,
            title: "Order Placed!",
            message: "Thank you for shopping with Glanz Costumes. We have received your order.",
        },
        confirmed: {
            subject: `Order Confirmed #${orderNumber}`,
            title: "Order Confirmed!",
            message: "Your order has been confirmed and is being processed.",
        },
        shipped: {
            subject: `Order Shipped #${orderNumber}`,
            title: "Order Shipped!",
            message: "Your order is on its way!",
        },
        delivered: {
            subject: `Order Delivered #${orderNumber}`,
            title: "Order Delivered!",
            message: "Your order has been delivered. We hope you enjoy it!",
        },
        cancelled: {
            subject: `Order Cancelled #${orderNumber}`,
            title: "Order Cancelled",
            message: "Your order has been cancelled.",
        },
        failed: {
            subject: `Payment Failed #${orderNumber}`,
            title: "Payment Failed",
            message: "We encountered an issue with your payment. Please try again.",
        },
    };

    const { subject, title, message } = config[status];

    try {
        const { data, error } = await resend.emails.send({
            from: `Glanz Costumes <${fromEmail}>`,
            to: email,
            subject: subject,
            html: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: sans-serif; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { text-align: center; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px; }
                .order-info { margin-bottom: 20px; background: #f9f9f9; padding: 15px; border-radius: 5px; }
                .items { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                .items th { text-align: left; border-bottom: 1px solid #ddd; padding: 10px; }
                .items td { padding: 10px; border-bottom: 1px solid #eee; }
                .total { text-align: right; font-size: 1.2em; font-weight: bold; margin-top: 20px; }
                .shipping { text-align: right; margin-top: 10px; color: #666; }
                .footer { text-align: center; font-size: 0.8em; color: #888; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px; }
                .item-image { width: 50px; height: 50px; object-fit: cover; border-radius: 4px; margin-right: 10px; vertical-align: middle; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>${title}</h1>
                    <p>${message}</p>
                </div>

                <div class="order-info">
                    <p><strong>Order Number:</strong> ${orderNumber}</p>
                    <p><strong>Total Amount:</strong> ₹${totalAmount.toLocaleString("en-IN")}</p>
                    <p><strong>Shipping To:</strong><br>
                    ${shippingAddress.full_name}<br>
                    ${shippingAddress.address_line1}${shippingAddress.address_line2 ? ", " + shippingAddress.address_line2 : ""}<br>
                    ${shippingAddress.city}, ${shippingAddress.state} - ${shippingAddress.pincode}<br>
                    Phone: ${shippingAddress.phone}
                    </p>
                    ${trackingNumber ? `<p><strong>Tracking Number:</strong> ${trackingNumber}</p>` : ""}
                </div>

                <table class="items">
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th>Qty</th>
                            <th>Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items
                            .map(
                                (item) => `
                            <tr>
                                <td>
                                    ${item.product_image_url ? `<img src="${item.product_image_url}" class="item-image" alt="${item.product_name}"/>` : ""}
                                    ${item.product_name}
                                    ${item.variant_name ? `<br><small style="color: #666;">${item.variant_name}</small>` : ""}
                                </td>
                                <td>${item.quantity}</td>
                                <td>₹${item.unit_price.toLocaleString("en-IN")}</td>
                            </tr>
                        `,
                            )
                            .join("")}
                    </tbody>
                </table>

                ${
                    shippingAmount
                        ? `<div class="shipping">
                        Shipping: ₹${shippingAmount.toLocaleString("en-IN")}
                    </div>`
                        : ""
                }

                <div class="total">
                    Total: ₹${totalAmount.toLocaleString("en-IN")}
                </div>

                <div class="footer">
                    <p>If you have any questions, please contact our support team.</p>
                    <p>&copy; ${new Date().getFullYear()} Glanz Costumes</p>
                </div>
            </div>
        </body>
        </html>
      `,
        });

        if (error) {
            console.error("Resend Email Error:", error);
        } else {
            console.log("Email sent successfully:", data?.id);
        }
    } catch (err) {
        console.error("Failed to send email:", err);
    }
}
