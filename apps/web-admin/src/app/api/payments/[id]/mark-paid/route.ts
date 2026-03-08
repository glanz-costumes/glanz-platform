/**
 * POST /api/payments/[id]/mark-paid
 * Manually mark a Razorpay payment as paid (admin only).
 * Use when the webhook did not update the payment (e.g. webhook failed or not configured).
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getCachedAdmin } from "@/lib/auth-cache";
import { sendOrderStatusUpdateEmail, type OrderEmailData } from "@glanz/email";

async function verifyAdmin(request: NextRequest, supabase: ReturnType<typeof createAdminClient>) {
  const auth = await getCachedAdmin(request, supabase);
  if ("error" in auth) return { error: auth.error, status: auth.status };
  return { user: auth.user };
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: paymentId } = await params;
    const supabase = createAdminClient();

    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { data: payment, error: fetchError } = await supabase
      .from("payments")
      .select("id, order_id, gateway, status")
      .eq("id", paymentId)
      .single();

    if (fetchError || !payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    if (payment.gateway !== "razorpay") {
      return NextResponse.json(
        { error: "Only Razorpay payments can be marked as paid here" },
        { status: 400 }
      );
    }

    if (payment.status === "completed") {
      return NextResponse.json(
        { error: "Payment is already marked as completed" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    const { error: updatePaymentError } = await supabase
      .from("payments")
      .update({
        status: "completed",
        paid_at: now,
      })
      .eq("id", paymentId);

    if (updatePaymentError) {
      console.error("Mark payment paid – update payments error:", updatePaymentError);
      return NextResponse.json(
        { error: updatePaymentError.message || "Failed to update payment" },
        { status: 500 }
      );
    }

    const { error: updateOrderError } = await supabase
      .from("orders")
      .update({ status: "confirmed" })
      .eq("id", payment.order_id);

    if (updateOrderError) {
      console.error("Mark payment paid – update order error:", updateOrderError);
      // Payment already updated; still return success
    } else {
      // Trigger confirmation email
      (async () => {
        try {
          const { data: orderData, error: orderFetchError } = await supabase
            .from("orders")
            .select(`
              *,
              customer:users!orders_customer_id_fkey(full_name, email)
            `)
            .eq("id", payment.order_id)
            .single();
          
          if (orderFetchError || !orderData?.customer?.email) {
            console.error("[Email] Failed to fetch order/customer for confirmation email:", orderFetchError);
            return;
          }

          const { data: orderItems } = await supabase
            .from("order_items")
            .select("*")
            .eq("order_id", payment.order_id);

          const { data: shippingAddr } = await supabase
            .from("addresses")
            .select("*")
            .eq("id", orderData.shipping_address_id)
            .single();

          const emailData: OrderEmailData = {
            orderNumber: orderData.order_number,
            customerName: orderData.customer.full_name || "Customer",
            customerEmail: orderData.customer.email,
            orderDate: new Date(orderData.created_at).toLocaleDateString("en-IN", {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
            totalAmount: Number(orderData.total_amount),
            items: (orderItems || []).map((item: any) => ({
              productName: item.product_name,
              variantName: item.variant_name || undefined,
              quantity: item.quantity,
              unitPrice: Number(item.unit_price),
              totalPrice: Number(item.total_price),
            })),
            shippingAddress: {
              fullName: shippingAddr?.full_name || (orderData.shipping_address as any)?.full_name || orderData.customer?.full_name || "Customer",
              addressLine1: shippingAddr?.address_line1 || (orderData.shipping_address as any)?.address_line1 || "",
              addressLine2: shippingAddr?.address_line2 || (orderData.shipping_address as any)?.address_line2 || "",
              city: shippingAddr?.city || (orderData.shipping_address as any)?.city || "",
              state: shippingAddr?.state || (orderData.shipping_address as any)?.state || "",
              pincode: shippingAddr?.pincode || (orderData.shipping_address as any)?.pincode || "",
              country: shippingAddr?.country || (orderData.shipping_address as any)?.country || "India",
              phone: shippingAddr?.phone || (orderData.shipping_address as any)?.phone || "",
            },
          };

          const emailResult = await sendOrderStatusUpdateEmail(emailData, "confirmed");
          console.log(`[Email] Payment marked paid - Order Confirmed email sent for ${payment.order_id}:`, emailResult);
        } catch (emailErr) {
          console.error("[Email] Error in manual payment confirmation email block:", emailErr);
        }
      })();
    }

    return NextResponse.json({
      success: true,
      message: "Payment marked as paid",
      payment_id: paymentId,
      order_id: payment.order_id,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    console.error("Mark payment paid error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
