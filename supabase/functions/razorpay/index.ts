// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Razorpay from "npm:razorpay";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
    // Check if keys are configured
    const RAZORPAY_KEY_ID = Deno.env.get("RAZORPAY_KEY_ID");
    const RAZORPAY_KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
        return new Response(
            JSON.stringify({
                error: "Razorpay keys are not configured in Supabase Edge Function secrets. Please run 'supabase secrets set RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=...'",
            }),
            {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
                status: 500,
            }
        );
    }

    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        const razorpay = new Razorpay({
            key_id: RAZORPAY_KEY_ID,
            key_secret: RAZORPAY_KEY_SECRET,
        });

        const { action, ...payload } = await req.json();

        if (action === "create_order") {
            const { amount, currency = "INR", receipt, order_id } = payload;

            const order = await razorpay.orders.create({
                amount: Math.round(amount * 100), // Razorpay expects amount in paise
                currency,
                receipt,
                notes: order_id ? { order_id } : {},
            });

            return new Response(JSON.stringify(order), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
                status: 200,
            });
        }

        if (action === "verify_payment") {
            const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_id } = payload;

            const crypto = await import("node:crypto");
            const generated_signature = crypto
                .createHmac("sha256", RAZORPAY_KEY_SECRET!)
                .update(razorpay_order_id + "|" + razorpay_payment_id)
                .digest("hex");

            if (generated_signature === razorpay_signature) {
                // Fetch payment details to get method info
                let paymentDetails: any = null;
                try {
                    // Fetch payment with card expansion
                    paymentDetails = await razorpay.payments.fetch(razorpay_payment_id, { "expand[]": "card" });
                } catch (fetchError) {
                    console.error("Error fetching payment details:", fetchError);
                    // Continue even if fetch fails, just won't have extra details
                }

                // Prepare update data
                const updateData: any = {
                    status: "completed",
                    gateway_payment_id: razorpay_payment_id,
                    gateway_order_id: razorpay_order_id,
                    gateway_signature: razorpay_signature,
                    paid_at: new Date().toISOString(),
                };

                // Add method specific details
                if (paymentDetails) {
                    updateData.payment_mode = "PRE-PAID";

                    if (paymentDetails.method === "card") {
                        updateData.payment_method = "CARD";
                        if (paymentDetails.card) {
                            updateData.card_last4 = paymentDetails.card.last4;
                            updateData.card_brand = paymentDetails.card.network;
                            updateData.card_type = paymentDetails.card.type;
                        }
                    } else if (paymentDetails.method === "upi") {
                        updateData.payment_method = "UPI";
                        updateData.upi_id = paymentDetails.vpa;
                    } else if (paymentDetails.method === "netbanking") {
                        updateData.payment_method = "NET_BANKING";
                        updateData.bank_name = paymentDetails.bank;
                    } else if (paymentDetails.method === "wallet") {
                        updateData.payment_method = "WALLET";
                        updateData.wallet_provider = paymentDetails.wallet;
                    } else {
                        updateData.payment_method = paymentDetails.method ? paymentDetails.method.toUpperCase() : "OTHER";
                    }
                }

                // Update payment and order in database
                const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
                const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
                const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

                const { error: paymentError } = await supabase.from("payments").update(updateData).eq("order_id", order_id);

                if (paymentError) throw paymentError;

                const { error: orderError } = await supabase.from("orders").update({ status: "placed" }).eq("id", order_id);

                if (orderError) throw orderError;

                // Consume exactly one reserved/eligible spin reward row only after payment is verified.
                const { error: consumeError } = await supabase.rpc("consume_reserved_spin_coupon_for_order", {
                    p_order_id: order_id,
                });

                if (consumeError) {
                    console.error("Coupon consume RPC failed after payment verification:", consumeError);
                }

                // Trigger invoice generation (fire and forget - don't block payment response)
                fetch(`${supabaseUrl}/functions/v1/generate-invoice`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${supabaseServiceRoleKey}`,
                    },
                    body: JSON.stringify({ order_id }),
                }).catch((err) => console.error("Invoice generation trigger failed:", err));

                return new Response(JSON.stringify({ success: true }), {
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                    status: 200,
                });
            } else {
                return new Response(JSON.stringify({ success: false, error: "Invalid signature" }), {
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                    status: 400,
                });
            }
        }

        return new Response(JSON.stringify({ error: "Invalid action" }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400,
        });
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 500,
        });
    }
});
