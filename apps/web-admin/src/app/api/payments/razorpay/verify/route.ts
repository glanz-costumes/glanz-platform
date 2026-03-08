/**
 * POST /api/payments/razorpay/verify
 * Verify Razorpay payment status
 * 
 * Body: { payment_id: string }
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { verifyRazorpayPayment, checkRazorpayPaymentStatus } from "@/lib/razorpay-client";

async function verifyAdmin(request: NextRequest, supabase: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized", status: 401 };
  }

  const token = authHeader.substring(7);
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);

  if (authError || !user) {
    return { error: "Invalid token", status: 401 };
  }

  const { data: userData } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!userData || userData.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);

    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const { payment_id, order_id } = body;

    if (!payment_id) {
      return NextResponse.json(
        { error: "payment_id is required" },
        { status: 400 }
      );
    }

    // Verify payment with Razorpay
    const verificationResult = await verifyRazorpayPayment(payment_id);

    if (!verificationResult.success) {
      return NextResponse.json(
        {
          error: verificationResult.error || "Failed to verify payment",
          error_code: verificationResult.error_code,
          error_description: verificationResult.error_description,
        },
        { status: 400 }
      );
    }

    const razorpayPayment = verificationResult.payment;

    if (!razorpayPayment) {
      return NextResponse.json(
        {
          error: "Payment data not found in verification result",
        },
        { status: 400 }
      );
    }

    // If order_id is provided, update the payment record in database
    if (order_id && razorpayPayment) {
      // Find the payment record in database
      const { data: paymentRecord, error: paymentError } = await supabase
        .from("payments")
        .select("*")
        .eq("order_id", order_id)
        .eq("gateway", "razorpay")
        .maybeSingle();

      if (paymentRecord && razorpayPayment) {
        // Map Razorpay status to our payment status
        let paymentStatus = "pending";
        if (razorpayPayment.status === "authorized") {
          paymentStatus = "pending";
        } else if (razorpayPayment.status === "captured") {
          paymentStatus = "completed";
        } else if (razorpayPayment.status === "refunded") {
          paymentStatus = "refunded";
        } else if (razorpayPayment.status === "failed") {
          paymentStatus = "failed";
        }

        // Update payment record
        const updateData: any = {
          status: paymentStatus,
          gateway_payment_id: razorpayPayment.id,
          gateway_order_id: razorpayPayment.order_id,
          amount_refunded: razorpayPayment.amount_refunded || 0,
        };

        if (razorpayPayment.status === "captured" && !paymentRecord.paid_at) {
          updateData.paid_at = new Date().toISOString();
        }

        if (razorpayPayment.status === "refunded" && !paymentRecord.refunded_at) {
          updateData.refunded_at = new Date().toISOString();
          updateData.refund_amount = razorpayPayment.amount_refunded || 0;
        }

        if (razorpayPayment.error_description) {
          updateData.failure_reason = razorpayPayment.error_description;
        }

        const { error: updateError } = await supabase
          .from("payments")
          .update(updateData)
          .eq("id", paymentRecord.id);

        if (updateError) {
          console.error("Failed to update payment record:", updateError);
        }
      }
    }

    // Return verification result
    return NextResponse.json({
      success: true,
      payment: razorpayPayment,
      status: razorpayPayment.status,
      amount: razorpayPayment.amount,
      currency: razorpayPayment.currency,
      captured: razorpayPayment.captured,
      amount_refunded: razorpayPayment.amount_refunded,
      method: razorpayPayment.method,
      created_at: razorpayPayment.created_at,
    });
  } catch (error: any) {
    console.error("Payment verification error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/payments/razorpay/verify?payment_id=xxx
 * Check Razorpay payment status (simpler endpoint)
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);

    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const payment_id = searchParams.get("payment_id");

    if (!payment_id) {
      return NextResponse.json(
        { error: "payment_id query parameter is required" },
        { status: 400 }
      );
    }

    // Check payment status with Razorpay
    const statusResult = await checkRazorpayPaymentStatus(payment_id);

    if (!statusResult.success) {
      return NextResponse.json(
        {
          error: statusResult.error || "Failed to check payment status",
          error_code: statusResult.error_code,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      status: statusResult.status,
      amount: statusResult.amount,
      currency: statusResult.currency,
      captured: statusResult.captured,
      amount_refunded: statusResult.amount_refunded,
      method: statusResult.method,
      created_at: statusResult.created_at,
    });
  } catch (error: any) {
    console.error("Payment status check error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
