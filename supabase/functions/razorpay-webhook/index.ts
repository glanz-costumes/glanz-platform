// @ts-nocheck
/// <reference lib="deno.ns" />
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Razorpay from "npm:razorpay";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

serve(async (req: Request) => {
    // Log EVERY request immediately to confirm connectivity
    console.error(`[LOG TEST] Webhook triggered: ${req.method} ${new URL(req.url).pathname}`);

    const signature = req.headers.get("x-razorpay-signature");
    const RAZORPAY_WEBHOOK_SECRET = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");

    if (!signature) {
        console.error("[Webhook] No signature header found");
        return new Response("No signature provided", { status: 400 });
    }

    if (!RAZORPAY_WEBHOOK_SECRET) {
        console.error("[Webhook] RAZORPAY_WEBHOOK_SECRET is not set in Supabase secrets");
        return new Response("Configuration error", { status: 500 });
    }

    try {
        const rawBody = await req.text();
        console.log(`[Webhook] Event received. Body length: ${rawBody.length}`);
        
        // Help verify secret without exposing it fully
        const maskedSecret = RAZORPAY_WEBHOOK_SECRET.substring(0, 3) + "..." + RAZORPAY_WEBHOOK_SECRET.substring(RAZORPAY_WEBHOOK_SECRET.length - 3);
        console.log(`[Webhook] Using Secret starting with: ${maskedSecret}`);
        console.log(`[Webhook] Secret contains spaces: ${RAZORPAY_WEBHOOK_SECRET.includes(" ")}`);

        const crypto = await import("node:crypto");
        const hmac = crypto.createHmac("sha256", RAZORPAY_WEBHOOK_SECRET);
        hmac.update(rawBody);
        const expectedSignature = hmac.digest("hex");

        console.log(`[Webhook] Received Signature: ${signature}`);
        console.log(`[Webhook] Expected Signature: ${expectedSignature}`);

        if (signature !== expectedSignature) {
            console.error("[Webhook] Signature mismatch!");
            return new Response("Invalid signature", { status: 401 });
        }

        const event = JSON.parse(rawBody);
        const { event: eventName, payload } = event;
        
        console.log(`Processing event: ${eventName}`);

        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

        let orderId: string | null = null;
        let gatewayPaymentId: string | null = null;

        // Handle Payment Link paid event
        if (eventName === "payment_link.paid") {
            const paymentLink = payload.payment_link.entity;
            const razorpayPayment = payload.payment.entity;
            gatewayPaymentId = razorpayPayment.id;

            console.log(`[Webhook] Payment Link Paid: ${paymentLink.id}, Payment: ${gatewayPaymentId}`);

            // 1. Try lookup by gateway_order_id (the Payment Link ID)
            const { data: payments } = await supabase
                .from("payments")
                .select("order_id")
                .eq("gateway_order_id", paymentLink.id);
            
            if (payments && payments.length > 0) {
                orderId = payments[0].order_id;
                console.log(`[Webhook] Found order via gateway_order_id: ${orderId}`);
            } 
            // 2. Fallback: Try lookup by notes (check both orderId and order_id)
            else {
                const notes = paymentLink.notes || razorpayPayment.notes || {};
                orderId = notes.orderId || notes.order_id;
                if (orderId) {
                    console.log(`[Webhook] Found order via notes: ${orderId}`);
                }
            }
        }
        // Handle Order paid event (legacy/standard checkout)
        else if (eventName === "order.paid") {
            const razorpayOrder = payload.order.entity;
            const razorpayPayment = payload.payment.entity;
            gatewayPaymentId = razorpayPayment.id;

            console.log(`[Webhook] Order Paid: ${razorpayOrder.id}, Payment: ${gatewayPaymentId}`);

            const { data: payments } = await supabase
                .from("payments")
                .select("order_id")
                .eq("gateway_order_id", razorpayOrder.id);

            if (payments && payments.length > 0) {
                orderId = payments[0].order_id;
                console.log(`[Webhook] Found order via gateway_order_id: ${orderId}`);
            } else {
                const notes = razorpayOrder.notes || razorpayPayment.notes || {};
                orderId = notes.orderId || notes.order_id;
                if (orderId) {
                    console.log(`[Webhook] Found order via notes: ${orderId}`);
                }
            }
        }
        // Handle standalone payment captured
        else if (eventName === "payment.captured") {
            const razorpayPayment = payload.payment.entity;
            gatewayPaymentId = razorpayPayment.id;
            const razorpayOrderId = razorpayPayment.order_id;
            
            console.log(`[Webhook] Payment Captured: ${gatewayPaymentId}, Order ID: ${razorpayOrderId}`);

            // 1. Try lookup by gateway_order_id (the Razorpay Order ID)
            if (razorpayOrderId) {
                const { data: payments } = await supabase
                    .from("payments")
                    .select("order_id")
                    .eq("gateway_order_id", razorpayOrderId);
                
                if (payments && payments.length > 0) {
                    orderId = payments[0].order_id;
                    console.log(`[Webhook] Found order via gateway_order_id (from payment.captured): ${orderId}`);
                }
            }

            // 3. Fallback: Try lookup by receipt (order_number)
            if (!orderId && razorpayPayment.receipt) {
                const { data: orderData } = await supabase
                    .from("orders")
                    .select("id")
                    .eq("order_number", razorpayPayment.receipt)
                    .single();
                if (orderData) {
                    orderId = orderData.id;
                    console.log(`[Webhook] Found order via receipt (from payment.captured): ${orderId}`);
                }
            }
        }

        // Final safe check: if still no orderId, but we have a receipt
        if (!orderId) {
            const receipt = payload.order?.entity?.receipt || payload.payment_link?.entity?.receipt || payload.payment?.entity?.receipt;
            if (receipt) {
                const { data: orderData } = await supabase
                    .from("orders")
                    .select("id")
                    .eq("order_number", receipt)
                    .single();
                if (orderData) {
                    orderId = orderData.id;
                    console.log(`[Webhook] Final fallback - Found order via receipt: ${orderId}`);
                }
            }
        }

        if (orderId) {
            console.log(`[Webhook] Updating status for Order ID: ${orderId}`);

            // Update Payment record
            const { error: paymentUpdateError } = await supabase
                .from("payments")
                .update({
                    status: "completed",
                    gateway_payment_id: gatewayPaymentId,
                    gateway_signature: signature,
                    paid_at: new Date().toISOString(),
                })
                .eq("order_id", orderId);
            
            if (paymentUpdateError) {
                console.error("[Webhook] Error updating payment:", paymentUpdateError);
            } else {
                console.log("[Webhook] Payment record updated to 'completed'");
            }

            // Update Order record - Use 'placed' status (standard for new paid orders)
            const { error: orderUpdateError } = await supabase
                .from("orders")
                .update({ status: "placed" })
                .eq("id", orderId);
            
            if (orderUpdateError) {
                console.error("[Webhook] Error updating order status:", orderUpdateError);
            } else {
                console.log("[Webhook] Order status updated to 'placed' successfully");

                const { error: consumeError } = await supabase.rpc("consume_reserved_spin_coupon_for_order", {
                    p_order_id: orderId,
                });

                if (consumeError) {
                    console.error("[Webhook] Coupon consume RPC failed:", consumeError);
                }
            }
        } else {
            console.warn("[Webhook] Could not determine Order ID for event:", eventName, "Payload:", JSON.stringify(payload));
        }

        return new Response("ok", { status: 200 });
    } catch (error: any) {
        console.error("Webhook error:", error);
        return new Response(error.message, { status: 500 });
    }
});
