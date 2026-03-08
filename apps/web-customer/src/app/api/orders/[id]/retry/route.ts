import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/**
 * Order Retry Payment API
 * POST /api/orders/[id]/retry
 * Re-generates a Razorpay order for an existing pending/failed order
 */

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { id: orderId } = await params;

        // Fetch order
        const { data: order, error } = await supabase
            .from("orders")
            .select("*, payments(*)")
            .eq("id", orderId)
            .eq("customer_id", user.id)
            .single();

        if (error || !order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Check if status is pending or failed
        const status = order.status.toLowerCase();
        if (status !== 'pending' && status !== 'failed') {
            return NextResponse.json({ error: `Order is in ${status} state and cannot be retried` }, { status: 400 });
        }

        // Call Razorpay edge function to create a new order
        const edgeFunctionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/razorpay`;
        const edgeResponse = await fetch(edgeFunctionUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({
                action: "create_order",
                amount: order.total_amount,
                currency: "INR",
                receipt: order.order_number,
                order_id: order.id,
            }),
        });

        if (!edgeResponse.ok) {
            const edgeError = await edgeResponse.text();
            return NextResponse.json({ error: `Razorpay error: ${edgeError}` }, { status: 500 });
        }

        const razorpayOrder = await edgeResponse.json();

        // Update payment record or create a new one if missing
        let payment = order.payments?.[0];
        if (payment) {
            await supabase
                .from("payments")
                .update({ gateway_order_id: razorpayOrder.id, status: 'pending' })
                .eq("id", payment.id);
        } else {
            const { data: newPayment } = await supabase
                .from("payments")
                .insert({
                    order_id: order.id,
                    amount: order.total_amount,
                    status: 'pending',
                    gateway: 'RAZORPAY',
                    gateway_order_id: razorpayOrder.id,
                    payment_mode: 'PRE-PAID'
                })
                .select()
                .single();
            payment = newPayment;
        }

        return NextResponse.json({
            success: true,
            razorpay_order_id: razorpayOrder.id,
            payment: { ...payment, gateway_order_id: razorpayOrder.id }
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
