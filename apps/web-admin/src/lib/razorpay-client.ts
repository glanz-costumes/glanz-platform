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
 * Create a Razorpay payment link (invoice) and send to customer
 * @param orderId - Razorpay order ID
 * @param customerEmail - Customer email address
 * @param customerName - Customer name
 * @param customerContact - Customer phone number
 * @param description - Payment description
 * @returns Payment link details
 */
export async function createRazorpayPaymentLink(
  orderId: string,
  customerEmail: string,
  customerName?: string,
  customerContact?: string,
  description?: string
) {
  try {
    const razorpay = getRazorpayClient();
    
    // Create invoice (payment link)
    const invoice = await razorpay.invoices.create({
      type: "link",
      order_id: orderId,
      customer: {
        name: customerName || "Customer",
        email: customerEmail,
        contact: customerContact || undefined,
      },
      line_items: [
        {
          name: description || "Order Payment",
          amount: 0, // Amount is taken from order
          currency: "INR",
        },
      ],
      email_notify: 1, // Send email notification
      sms_notify: customerContact ? 1 : 0, // Send SMS if contact provided
      expire_by: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // Expire in 7 days
    });

    return {
      success: true,
      invoice: {
        id: invoice.id,
        entity: invoice.entity,
        order_id: invoice.order_id,
        invoice_number: invoice.invoice_number,
        customer_id: invoice.customer_id,
        customer_details: invoice.customer_details,
        line_items: invoice.line_items,
        payment_id: invoice.payment_id,
        status: invoice.status,
        expire_by: invoice.expire_by,
        issued_at: invoice.issued_at,
        paid_at: invoice.paid_at,
        cancelled_at: invoice.cancelled_at,
        short_url: invoice.short_url,
        url: invoice.url,
        view_less: invoice.view_less,
        billing_start: invoice.billing_start,
        billing_end: invoice.billing_end,
        type: invoice.type,
        group_taxes_discounts: invoice.group_taxes_discounts,
        created_at: invoice.created_at,
        idempotency_key: invoice.idempotency_key,
      },
      payment_link: invoice.short_url || invoice.url,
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