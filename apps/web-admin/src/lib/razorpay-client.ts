/**
 * Razorpay Client Utility
 * Handles Razorpay payment verification and status checking
 */

import Razorpay from "razorpay";

/**
 * Initialize Razorpay client with test credentials
 */
export function getRazorpayClient(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay credentials not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables."
    );
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

/**
 * Verify Razorpay payment by payment ID
 * @param paymentId - Razorpay payment ID
 * @returns Payment details from Razorpay
 */
export async function verifyRazorpayPayment(paymentId: string) {
  try {
    const razorpay = getRazorpayClient();
    const payment = await razorpay.payments.fetch(paymentId);

    return {
      success: true,
      payment: {
        id: payment.id,
        entity: payment.entity,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        order_id: payment.order_id,
        invoice_id: payment.invoice_id,
        international: payment.international,
        method: payment.method,
        amount_refunded: payment.amount_refunded,
        refund_status: payment.refund_status,
        captured: payment.captured,
        description: payment.description,
        card_id: payment.card_id,
        bank: payment.bank,
        wallet: payment.wallet,
        vpa: payment.vpa,
        email: payment.email,
        contact: payment.contact,
        notes: payment.notes,
        fee: payment.fee,
        tax: payment.tax,
        error_code: payment.error_code,
        error_description: payment.error_description,
        error_source: payment.error_source,
        error_step: payment.error_step,
        error_reason: payment.error_reason,
        acquirer_data: payment.acquirer_data,
        created_at: payment.created_at,
      },
    };
  } catch (error: any) {
    console.error("Razorpay payment verification error:", error);
    return {
      success: false,
      error: error.message || "Failed to verify payment",
      error_code: error.error?.code || error.statusCode || "UNKNOWN_ERROR",
      error_description: error.error?.description || error.message,
    };
  }
}

/**
 * Check Razorpay payment status by payment ID
 * @param paymentId - Razorpay payment ID
 * @returns Payment status (authorized, captured, refunded, failed, etc.)
 */
export async function checkRazorpayPaymentStatus(paymentId: string) {
  try {
    const razorpay = getRazorpayClient();
    const payment = await razorpay.payments.fetch(paymentId);

    return {
      success: true,
      status: payment.status, // authorized, captured, refunded, failed, etc.
      amount: payment.amount,
      currency: payment.currency,
      captured: payment.captured,
      amount_refunded: payment.amount_refunded,
      method: payment.method,
      created_at: payment.created_at,
    };
  } catch (error: any) {
    console.error("Razorpay payment status check error:", error);
    return {
      success: false,
      error: error.message || "Failed to check payment status",
      error_code: error.error?.code || error.statusCode || "UNKNOWN_ERROR",
    };
  }
}

/**
 * Get all payments for a Razorpay order
 * @param orderId - Razorpay order ID
 * @returns Array of payments for the order
 */
export async function getRazorpayOrderPayments(orderId: string) {
  try {
    const razorpay = getRazorpayClient();
    const payments = await razorpay.orders.fetchPayments(orderId);

    return {
      success: true,
      payments: payments.items || [],
      count: payments.count || 0,
    };
  } catch (error: any) {
    console.error("Razorpay order payments fetch error:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch order payments",
      error_code: error.error?.code || error.statusCode || "UNKNOWN_ERROR",
      payments: [],
      count: 0,
    };
  }
}
