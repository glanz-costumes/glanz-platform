import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/**
 * Payment Verification API
 * POST /api/orders/verify-payment
 */

export async function POST(request: NextRequest) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const payload = await request.json();
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_id } = payload;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !order_id) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        // Call Razorpay edge function to verify
        const rawSupabaseUrl = 'https://dekelkpmdmskcewkwmqb.supabase.co';
        const edgeFunctionUrl = `${rawSupabaseUrl}/functions/v1/razorpay`;
        const edgeResponse = await fetch(edgeFunctionUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({
                action: "verify_payment",
                razorpay_order_id,
                razorpay_payment_id,
                razorpay_signature,
                order_id,
            }),
        });

        if (!edgeResponse.ok) {
            const edgeError = await edgeResponse.text();
            return NextResponse.json({ error: `Verification error: ${edgeError}` }, { status: 500 });
        }

        const result = await edgeResponse.json();
        return NextResponse.json(result);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
