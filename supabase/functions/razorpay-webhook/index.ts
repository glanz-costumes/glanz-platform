import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Razorpay from "npm:razorpay";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const RAZORPAY_WEBHOOK_SECRET = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");

serve(async (req) => {
    const signature = req.headers.get("x-razorpay-signature");

    if (!signature) {
        return new Response("No signature provided", { status: 400 });
    }

    try {
        const rawBody = await req.text();
        const crypto = await import("node:crypto");
        const expectedSignature = crypto.createHmac("sha256", RAZORPAY_WEBHOOK_SECRET!).update(rawBody).digest("hex");

        if (signature !== expectedSignature) {
            return new Response("Invalid signature", { status: 401 });
        }

        const event = JSON.parse(rawBody);
        const { event: eventName, payload } = event;

        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

        // Handle Payment Link paid event (for Payment Links API)
        if (eventName === "payment_link.paid") {
            const paymentLink = payload.payment_link.entity;
            const razorpayPayment = payload.payment.entity;

            // Look up payment using payment_link_id (stored in gateway_order_id field)
            const { data: payment } = await supabase
                .from("payments")
                .select("order_id")
                .eq("gateway_order_id", paymentLink.id)
                .single();

            if (payment) {
                await supabase
                    .from("payments")
                    .update({
                        status: "completed",
                        gateway_payment_id: razorpayPayment.id,
                        gateway_signature: signature,
                        paid_at: new Date().toISOString(),
                    })
                    .eq("order_id", payment.order_id);

                await supabase.from("orders").update({ status: "confirmed" }).eq("id", payment.order_id);
            }
        }
        // Handle Order paid event (for legacy Razorpay Orders API - backwards compatibility)
        else if (eventName === "order.paid") {
            const razorpayOrder = payload.order.entity;
            const razorpayPayment = payload.payment.entity;

            const { data: payment } = await supabase
                .from("payments")
                .select("order_id")
                .eq("gateway_order_id", razorpayOrder.id)
                .single();

            if (payment) {
                await supabase
                    .from("payments")
                    .update({
                        status: "completed",
                        gateway_payment_id: razorpayPayment.id,
                        gateway_signature: signature,
                        paid_at: new Date().toISOString(),
                    })
                    .eq("order_id", payment.order_id);

                await supabase.from("orders").update({ status: "confirmed" }).eq("id", payment.order_id);
            }
        }

        return new Response("ok", { status: 200 });
    } catch (error: any) {
        console.error("Webhook error:", error);
        return new Response(error.message, { status: 500 });
    }
});
