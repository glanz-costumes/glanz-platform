/**
 * Order Detail API
 * GET /api/orders/[id] - Get order details
 * PATCH /api/orders/[id] - Update order status
 * DELETE /api/orders/[id] - Delete order (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";
import { logOrderAuditEvent, OrderAuditAction } from "@/lib/audit-logger";
import { calculateCommission } from "@/lib/commission-calculator";
import { cancelRazorpayPaymentLink } from "@/lib/razorpay-client";
import { sendOrderStatusUpdateEmail, type OrderEmailData } from "@glanz/email";

// Helper to format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

// GET - Get order details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Use verifyAdminAuth
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    // Get order with all related data
    let { data: orderData, error: orderError } = await supabase
      .from("orders")
      .select(`
        *,
        vendor:vendors!orders_vendor_id_fkey(
          id,
          store_name,
          business_name,
          email,
          phone,
          subscription_plan,
          subscription_status
        ),
        customer:users!orders_customer_id_fkey(
          id,
          full_name,
          email,
          phone
        ),
        coupon:coupons(
          id,
          code,
          name,
          discount_value,
          discount_type
        )
      `)
      .eq("id", id)
      .single();

    // Fallback for schema compatibility
    if (orderError) {
      const errorMessage = `${orderError.message || ""} ${orderError.details || ""}`.toLowerCase();
      if (errorMessage.includes("column") || errorMessage.includes("does not exist")) {
        console.warn("[Orders Detail] Schema drift detected, retrying with minimal select:", orderError.message);
        const minimalResult = await supabase
          .from("orders")
          .select(`
            id,
            order_number,
            customer_id,
            vendor_id,
            status,
            total_amount,
            subtotal,
            shipping_address_id,
            shipping_address,
            estimated_delivery_date,
            shipped_at,
            delivered_at,
            tracking_number,
            tracking_url,
            customer_notes,
            vendor_notes,
            created_at,
            updated_at,
            vendor:vendors!orders_vendor_id_fkey(
              id,
              store_name,
              business_name,
              email,
              phone
            ),
            customer:users!orders_customer_id_fkey(
              id,
              full_name,
              email,
              phone
            ),
            coupon:coupons(
              id,
              code,
              name,
              discount_value,
              discount_type
            )
          `)
          .eq("id", id)
          .single();
        
        orderData = minimalResult.data;
        orderError = minimalResult.error;
      }
    }

    if (orderError || !orderData) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Log order view (optional, non-blocking)
    try {
      await logOrderAuditEvent(
        user.id,
        "order_viewed",
        id,
        {},
        request,
        {
          order_number: orderData.order_number,
          vendor_id: orderData.vendor_id,
          customer_id: orderData.customer_id,
          total_amount: orderData.total_amount,
          commission_amount: (orderData as any).commission_amount ?? undefined,
          vendor_payable: (orderData as any).vendor_payable ?? undefined,
          settlement_id: (orderData as any).settlement_id,
        }
      );
    } catch (auditError) {
      // Non-blocking: Continue even if audit logging fails
      console.error("Failed to log order view audit:", auditError);
    }

    // Get order items - only essential columns + variant color/size
    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select(`id, product_id, variant_id, product_name, variant_name, product_image_url, unit_price, quantity, total_price, original_price, is_returned, created_at,
        variant:product_variants (
          color:product_colors ( color_name ),
          size:product_sizes ( size_name )
        )`)
      .eq("order_id", id)
      .order("created_at", { ascending: true });

    if (itemsError) {
      console.error("Order items fetch error:", itemsError);
    }

    // Get payment information - only essential columns
    const { data: payments, error: paymentsError } = await supabase
      .from("payments")
      .select("id, amount, status, gateway, gateway_payment_id, gateway_order_id, transaction_id, receipt_url, paid_at, created_at, updated_at")
      .eq("order_id", id)
      .order("created_at", { ascending: false });

    if (paymentsError) {
      console.error("Payments fetch error:", paymentsError);
    }

    // Get settlement if settlement_id exists
    let settlement = null;
    if (orderData.settlement_id) {
      try {
        const { data: settlementData, error: settlementError } = await supabase
          .from("settlements")
          .select("id, settlement_period_start, settlement_period_end, settlement_status, net_settlement_amount")
          .eq("id", orderData.settlement_id)
          .maybeSingle();
        
        if (!settlementError && settlementData) {
          settlement = {
            ...settlementData,
            settlement_period_start: settlementData.settlement_period_start || null,
            settlement_period_end: settlementData.settlement_period_end || null,
          };
        }
      } catch (error) {
        console.error("Error fetching settlement:", error);
      }
    }

    const order = {
      ...orderData,
      settlement,
    };

    return NextResponse.json({
      order: {
        ...order,
        items: items || [],
        payments: payments || [],
      },
    });
  } catch (error: any) {
    console.error("Order detail API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// PATCH - Update order status
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Use verifyAdminAuth
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    // Get current order BEFORE updating
    const { data: currentOrder, error: fetchError } = await supabase
      .from("orders")
      .select(`
        status, 
        admin_notes, 
        shipped_at, 
        delivered_at, 
        tracking_number, 
        tracking_url,
        courier_partner_name,
        awb_id,
        courier_notes,
        order_number, 
        vendor_id, 
        customer_id, 
        total_amount, 
        commission_amount, 
        commission_rate,
        vendor_payable, 
        settlement_id,
        settlement_status,
        payout_reference,
        plan_at_order_time,
        payment_method_at_order_time
      `)
      .eq("id", id)
      .single();

    if (fetchError || !currentOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await request.json();
    const { 
      status, 
      admin_notes, 
      recalculate_commission, 
      settlement_status,
      payout_reference,
      settlement_amount,
      settlement_transaction_type,
      settlement_notes,
      courier_partner_name,
      awb_id,
      courier_notes: new_courier_notes
    } = body;

    // Validate status
    const validStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned", "refunded"];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
    }

    const updateData: any = { updated_at: new Date().toISOString() };
    const changes: Record<string, { from: any; to: any }> = {};

    if (status && status !== currentOrder.status) {
      if (status === "shipped") {
        const hasCourierInfo = (courier_partner_name?.trim()) || (awb_id?.trim()) || (currentOrder.courier_partner_name?.trim()) || (currentOrder.awb_id?.trim());
        if (!hasCourierInfo) {
          return NextResponse.json({ error: "Shipping information required" }, { status: 400 });
        }
      }
      
      updateData.status = status;
      const now = new Date().toISOString();
      if (status === "shipped" && !currentOrder.shipped_at) updateData.shipped_at = now;
      if (status === "delivered" && !currentOrder.delivered_at) updateData.delivered_at = now;

      changes.status = { from: currentOrder.status, to: status };

      if (status === "cancelled") {
        try {
          const { data: payments } = await supabase
            .from("payments")
            .select("gateway_order_id")
            .eq("order_id", id)
            .eq("gateway", "razorpay")
            .eq("status", "pending")
            .maybeSingle();

          if (payments?.gateway_order_id) await cancelRazorpayPaymentLink(payments.gateway_order_id);
        } catch (e) { console.error(e); }
      }
    }

    if (admin_notes !== undefined && admin_notes !== currentOrder.admin_notes) {
      updateData.admin_notes = admin_notes;
      changes.admin_notes = { from: currentOrder.admin_notes ?? null, to: admin_notes ?? null };
    }

    // Courier info
    if (status === "shipped" || courier_partner_name !== undefined || awb_id !== undefined) {
      if (courier_partner_name !== undefined) updateData.courier_partner_name = courier_partner_name || null;
      if (awb_id !== undefined) updateData.awb_id = awb_id || null;
    }
    
    if (new_courier_notes !== undefined) updateData.courier_notes = new_courier_notes || null;

    if (recalculate_commission === true) {
      const commissionCalc = calculateCommission(currentOrder.total_amount, currentOrder.plan_at_order_time, currentOrder.payment_method_at_order_time);
      updateData.commission_amount = commissionCalc.commissionAmount;
      updateData.vendor_payable = commissionCalc.vendorPayable;
      updateData.commission_rate = commissionCalc.commissionRate;
    }

    if (settlement_status !== undefined) updateData.settlement_status = settlement_status;
    if (payout_reference !== undefined) updateData.payout_reference = payout_reference || null;

    // Update order
    const { data: order, error } = await supabase
      .from("orders")
      .update(updateData)
      .eq("id", id)
      .select(`
        *,
        vendor:vendors!orders_vendor_id_fkey(id, store_name, email),
        customer:users!orders_customer_id_fkey(id, full_name, email)
      `)
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Log audit event
    if (Object.keys(changes).length > 0) {
      let action: OrderAuditAction = "order_status_updated";
      await logOrderAuditEvent(user.id, action, id, changes, request, {
        order_number: currentOrder.order_number,
        vendor_id: currentOrder.vendor_id,
        customer_id: currentOrder.customer_id,
        total_amount: currentOrder.total_amount,
        commission_amount: updateData.commission_amount ?? currentOrder.commission_amount,
        vendor_payable: updateData.vendor_payable ?? currentOrder.vendor_payable,
        settlement_id: currentOrder.settlement_id,
      });
    }

    // Email update (async)
    if (status && status !== currentOrder.status) {
      (async () => {
        try {
          const targetEmail = order?.customer?.email;
          if (!targetEmail) return;

          const { data: orderItems } = await supabase.from("order_items").select("*").eq("order_id", id);
          const emailData: OrderEmailData = {
            orderNumber: order.order_number || id,
            customerName: order.customer?.full_name || "Customer",
            customerEmail: targetEmail,
            orderDate: new Date(order.created_at).toLocaleDateString("en-IN"),
            totalAmount: Number(order.total_amount),
            items: (orderItems || []).map((item: any) => ({
              productName: item.product_name,
              quantity: item.quantity,
              unitPrice: Number(item.unit_price),
              totalPrice: Number(item.total_price),
            })),
            shippingAddress: {
              fullName: order.customer?.full_name || "Customer",
              addressLine1: "", city: "", state: "", pincode: "", country: "India", phone: ""
            }
          };
          await sendOrderStatusUpdateEmail(emailData, status);
        } catch (e) { console.error(e); }
      })();
    }

    return NextResponse.json({ success: true, order });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// DELETE - Delete order (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Use verifyAdminAuth
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const { data: orderData, error: fetchError } = await supabase.from("orders").select("*").eq("id", id).single();
    if (fetchError || !orderData) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const { error: deleteError } = await supabase.from("orders").delete().eq("id", id);
    if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 500 });

    await logOrderAuditEvent(user.id, "order_deleted", id, { status: { from: orderData.status, to: "deleted" } }, request, {
      order_number: orderData.order_number,
      vendor_id: orderData.vendor_id,
      customer_id: orderData.customer_id,
      total_amount: orderData.total_amount,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}