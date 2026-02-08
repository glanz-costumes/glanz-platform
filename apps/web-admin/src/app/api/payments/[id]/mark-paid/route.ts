/**
 * POST /api/payments/[id]/mark-paid
 * Manually mark a Razorpay payment as paid (admin only).
 * Use when the webhook did not update the payment (e.g. webhook failed or not configured).
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getCachedAdmin } from "@/lib/auth-cache";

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
