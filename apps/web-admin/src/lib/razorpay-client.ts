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

/**
 * Create a Razorpay order
 * @param amount - Amount in paise (smallest currency unit)
 * @param currency - Currency code (default: INR)
 * @param receipt - Receipt identifier
 * @param notes - Additional notes
 * @returns Razorpay order details
 */
export async function createRazorpayOrder(
  amount: number,
  receipt: string,
  currency: string = "INR",
  notes?: Record<string, string>
) {
  try {
    const razorpay = getRazorpayClient();
    const order = await razorpay.orders.create({
      amount: amount, // Amount in paise
      currency: currency,
      receipt: receipt,
      notes: notes || {},
    });

    return {
      success: true,
      order: {
        id: order.id,
        entity: order.entity,
        amount: order.amount,
        amount_paid: order.amount_paid,
        amount_due: order.amount_due,
        currency: order.currency,
        receipt: order.receipt,
        status: order.status,
        attempts: order.attempts,
        notes: order.notes,
        created_at: order.created_at,
      },
    };
  } catch (error: any) {
    console.error("Razorpay order creation error:", error);
    return {
      success: false,
      error: error.message || "Failed to create Razorpay order",
      error_code: error.error?.code || error.statusCode || "UNKNOWN_ERROR",
    };
  }
}

/**
 * Create a Razorpay Payment Link (Razorpay sends email/SMS automatically)
 * @param amount - Amount in paise (smallest currency unit)
 * @param customerEmail - Customer email address
 * @param customerName - Customer name
 * @param customerContact - Customer phone number (without +, e.g., "9198xxxxxx")
 * @param description - Payment description
 * @param orderId - Internal order ID for notes
 * @param callbackUrl - Optional callback URL after payment
 * @returns Payment link details
 */
export async function createRazorpayPaymentLink(
  amount: number,
  customerEmail: string,
  customerName: string,
  customerContact: string,
  description: string,
  orderId?: string,
  callbackUrl?: string
) {
  try {
    const razorpay = getRazorpayClient();
    
    // Format phone number (remove + if present, Razorpay expects E.164 without +)
    const formattedContact = customerContact.replace(/^\+/, "");
    
    // Create payment link (Razorpay will send email/SMS automatically)
    const paymentLink = await razorpay.paymentLink.create({
      amount: amount, // Amount in paise
      currency: "INR",
      description: description,
      customer: {
        name: customerName,
        email: customerEmail,
        contact: formattedContact,
      },
      notify: {
        sms: true,
        email: true,
      },
      callback_url: callbackUrl,
      callback_method: "get",
      notes: orderId ? {
        orderId: orderId,
      } : {},
      expire_by: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // Expire in 7 days
    });

    return {
      success: true,
      paymentLink: {
        id: paymentLink.id,
        amount: paymentLink.amount,
        currency: paymentLink.currency,
        status: paymentLink.status,
        short_url: paymentLink.short_url,
        description: paymentLink.description,
      },
      payment_link_id: paymentLink.id,
      short_url: paymentLink.short_url,
    };
  } catch (error: any) {
    console.error("Razorpay payment link creation error:", error);
    return {
      success: false,
      error: error.message || "Failed to create payment link",
      error_code: error.error?.code || error.statusCode || "UNKNOWN_ERROR",
    };
  }
}

/**
 * Cancel a Razorpay Payment Link
 * @param paymentLinkId - Razorpay payment link ID
 * @returns Success status
 */
export async function cancelRazorpayPaymentLink(paymentLinkId: string) {
  try {
    const razorpay = getRazorpayClient();
    const result = await razorpay.paymentLink.cancel(paymentLinkId);

    return {
      success: true,
      status: result.status,
    };
  } catch (error: any) {
    console.error("Razorpay payment link cancellation error:", error);
    return {
      success: false,
      error: error.message || "Failed to cancel payment link",
      error_code: error.error?.code || error.statusCode || "UNKNOWN_ERROR",
    };
  }
}