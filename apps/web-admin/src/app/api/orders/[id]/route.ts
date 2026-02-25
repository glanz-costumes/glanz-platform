/**
 * Order Detail API
 * GET /api/orders/[id] - Get order details
 * PATCH /api/orders/[id] - Update order status
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { logOrderAuditEvent, OrderAuditAction } from "@/lib/audit-logger";
import { calculateCommission } from "@/lib/commission-calculator";
import { getCachedAdmin } from "@/lib/auth-cache";
import { cancelRazorpayPaymentLink } from "@/lib/razorpay-client";
import { sendOrderStatusUpdateEmail, type OrderEmailData } from "@glanz/email";
// Reward system - disabled for MVP, can be enabled later
// import { processOrderRewards } from "@/lib/reward-service";

// Helper to format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

// Legacy verifyAdmin for backward compatibility
async function verifyAdmin(request: NextRequest, supabase: any) {
  const auth = await getCachedAdmin(request, supabase);
  if ("error" in auth) {
    return { error: auth.error, status: auth.status };
  }
  return { user: auth.user };
}

// GET - Get order details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Get order with all related data
    const { data: orderData, error: orderError } = await supabase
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
        )
      `)
      .eq("id", id)
      .single();

    if (orderError || !orderData) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Log order view (optional, non-blocking)
    try {
      await logOrderAuditEvent(
        auth.user.id,
        "order_viewed",
        id,
        {},
        request,
        {
          order_number: orderData.order_number,
          vendor_id: orderData.vendor_id,
          customer_id: orderData.customer_id,
          total_amount: orderData.total_amount,
          commission_amount: orderData.commission_amount ?? undefined,
          vendor_payable: orderData.vendor_payable ?? undefined,
          settlement_id: orderData.settlement_id,
        }
      );
    } catch (auditError) {
      // Non-blocking: Continue even if audit logging fails
      console.error("Failed to log order view audit:", auditError);
    }

    // Get order items - only essential columns
    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("id, product_id, variant_id, product_name, variant_name, product_image_url, unit_price, quantity, total_price, original_price, is_returned, created_at")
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
        
        // Only set settlement if data exists and no error (allow for missing settlements)
        if (!settlementError && settlementData) {
          // Ensure settlement_period_start and settlement_period_end exist (they should always exist, but handle edge cases)
          settlement = {
            ...settlementData,
            settlement_period_start: settlementData.settlement_period_start || null,
            settlement_period_end: settlementData.settlement_period_end || null,
          };
        } else if (settlementError && settlementError.code !== 'PGRST116') {
          // Log error but don't fail the request (non-critical)
          console.error("Failed to fetch settlement for order:", settlementError);
        }
      } catch (error) {
        // Non-critical: Log but don't fail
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
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Get current order BEFORE updating (to capture "from" values for audit log)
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
      courier_notes
    } = body;

    // Validate status
    const validStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "returned",
      "refunded",
    ];

    if (status && !validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
    }

    // Build update object
    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    // Track changes for audit logging
    const changes: Record<string, { from: any; to: any }> = {};

    if (status && status !== currentOrder.status) {
      // Validate required fields when status is "shipped"
      if (status === "shipped") {
        // Require courier partner name OR AWB ID (at least one must be provided)
        const hasCourierInfo = (courier_partner_name && courier_partner_name.trim()) || 
                               (awb_id && awb_id.trim()) ||
                               (currentOrder.courier_partner_name && currentOrder.courier_partner_name.trim()) ||
                               (currentOrder.awb_id && currentOrder.awb_id.trim());
        
        if (!hasCourierInfo) {
          return NextResponse.json(
            { 
              error: "Shipping information required", 
              details: "Courier partner name or AWB ID is required when marking order as shipped" 
            },
            { status: 400 }
          );
        }
      }
      
      updateData.status = status;
      
      // Set timestamps based on status
      const now = new Date().toISOString();
      if (status === "shipped" && !currentOrder.shipped_at) {
        updateData.shipped_at = now;
        changes.shipped_at = { from: currentOrder.shipped_at ?? null, to: now };
      } else if (status === "delivered" && !currentOrder.delivered_at) {
        updateData.delivered_at = now;
        changes.delivered_at = { from: currentOrder.delivered_at ?? null, to: now };
        
        // For COD orders, mark payment as completed when order is delivered
        const isCOD = currentOrder.payment_method_at_order_time === "cod" || 
                     currentOrder.payment_method_at_order_time === "cash_on_delivery";
        
        if (isCOD) {
          // For COD orders, check if payment record exists
          // If not, create it with completed status (payment was collected at delivery)
          // If it exists, update it to completed
          const { data: existingPayment } = await supabase
            .from("payments")
            .select("id, status")
            .eq("order_id", id)
            .eq("gateway", "cash_on_delivery")
            .maybeSingle();
          
          if (!existingPayment) {
            // Create payment record with completed status (vendor collected cash at delivery)
            const { error: paymentCreateError } = await supabase
              .from("payments")
              .insert({
                order_id: id,
                amount: currentOrder.total_amount,
                status: "completed",
                gateway: "cash_on_delivery",
                payment_mode: "POST-PAID",
                payment_method: "COD",
                paid_at: now,
                created_at: now,
                updated_at: now,
              });
            
            if (paymentCreateError) {
              console.error("Failed to create COD payment record:", paymentCreateError);
              // Don't fail the order update if payment creation fails, but log it
            } else {
              changes.payment_status = { from: null, to: "completed" };
              console.log(`[COD Order Delivered] Order ${currentOrder.order_number}: Vendor collected cash payment of ₹${currentOrder.total_amount}. Payment record created with completed status.`);
            }
          } else {
            // Update existing payment record to completed
            const { error: paymentUpdateError } = await supabase
              .from("payments")
              .update({
                status: "completed",
                paid_at: now,
                updated_at: now,
              })
              .eq("order_id", id)
              .eq("gateway", "cash_on_delivery");
            
            if (paymentUpdateError) {
              console.error("Failed to update COD payment status:", paymentUpdateError);
              // Don't fail the order update if payment update fails, but log it
            } else {
              changes.payment_status = { from: existingPayment.status || "pending", to: "completed" };
              console.log(`[COD Order Delivered] Order ${currentOrder.order_number}: Vendor collected cash payment of ₹${currentOrder.total_amount}. Payment status updated to completed.`);
            }
          }
        }
      }

      changes.status = { from: currentOrder.status, to: status };

      // Cancel Razorpay payment link if order is cancelled
      if (status === "cancelled") {
        try {
          const { data: payments } = await supabase
            .from("payments")
            .select("gateway_order_id")
            .eq("order_id", id)
            .eq("gateway", "razorpay")
            .eq("status", "pending")
            .maybeSingle();

          if (payments?.gateway_order_id) {
            await cancelRazorpayPaymentLink(payments.gateway_order_id);
            console.log(`[Admin Order Cancelled] Razorpay payment link ${payments.gateway_order_id} cancelled for order ${id}`);
          }
        } catch (cancelError) {
          console.error("Failed to cancel Razorpay payment link:", cancelError);
        }
      }

      // Reward points processing - DISABLED for MVP
      // TODO: Enable reward system later
      // if (status === "delivered" && currentOrder.status !== "delivered") {
      //   processOrderRewards(id).catch((error) => {
      //     console.error("Failed to process order rewards:", error);
      //   });
      // }
    }

    if (admin_notes !== undefined && admin_notes !== currentOrder.admin_notes) {
      updateData.admin_notes = admin_notes;
      changes.admin_notes = {
        from: currentOrder.admin_notes ?? null,
        to: admin_notes ?? null,
      };
    }

    // Handle courier information (for shipping)
    // If status is being changed to shipped, ensure courier info is saved
    if (status === "shipped") {
      // Use provided values or keep existing ones
      const finalCourierName = courier_partner_name !== undefined ? courier_partner_name : currentOrder.courier_partner_name;
      const finalAwbId = awb_id !== undefined ? awb_id : currentOrder.awb_id;
      
      if (finalCourierName !== currentOrder.courier_partner_name) {
        updateData.courier_partner_name = finalCourierName || null;
        changes.courier_partner_name = {
          from: currentOrder.courier_partner_name ?? null,
          to: finalCourierName || null,
        };
      }
      
      if (finalAwbId !== currentOrder.awb_id) {
        updateData.awb_id = finalAwbId || null;
        changes.awb_id = {
          from: currentOrder.awb_id ?? null,
          to: finalAwbId || null,
        };
      }
    } else {
      // For non-shipped status changes, update if explicitly provided
      if (courier_partner_name !== undefined && courier_partner_name !== currentOrder.courier_partner_name) {
        updateData.courier_partner_name = courier_partner_name || null;
        changes.courier_partner_name = {
          from: currentOrder.courier_partner_name ?? null,
          to: courier_partner_name || null,
        };
      }

      if (awb_id !== undefined && awb_id !== currentOrder.awb_id) {
        updateData.awb_id = awb_id || null;
        changes.awb_id = {
          from: currentOrder.awb_id ?? null,
          to: awb_id || null,
        };
      }
    }

    if (courier_notes !== undefined && courier_notes !== currentOrder.courier_notes) {
      updateData.courier_notes = courier_notes || null;
      changes.courier_notes = {
        from: currentOrder.courier_notes ?? null,
        to: courier_notes || null,
      };
    }

    // Handle commission recalculation
    if (recalculate_commission === true) {
      try {
        const commissionCalc = calculateCommission(
          currentOrder.total_amount,
          currentOrder.plan_at_order_time,
          currentOrder.payment_method_at_order_time
        );

        const oldCommissionAmount = currentOrder.commission_amount ?? 0;
        const oldVendorPayable = currentOrder.vendor_payable ?? 0;
        const oldCommissionRate = currentOrder.commission_rate ?? null;

        if (
          commissionCalc.commissionAmount !== oldCommissionAmount ||
          commissionCalc.vendorPayable !== oldVendorPayable ||
          commissionCalc.commissionRate !== oldCommissionRate
        ) {
          updateData.commission_amount = commissionCalc.commissionAmount;
          updateData.vendor_payable = commissionCalc.vendorPayable;
          updateData.commission_rate = commissionCalc.commissionRate;

          changes.commission_amount = {
            from: oldCommissionAmount,
            to: commissionCalc.commissionAmount,
          };
          changes.vendor_payable = {
            from: oldVendorPayable,
            to: commissionCalc.vendorPayable,
          };
          changes.commission_rate = {
            from: oldCommissionRate,
            to: commissionCalc.commissionRate,
          };
        }
      } catch (calcError: any) {
        console.error("Commission recalculation error:", calcError);
        return NextResponse.json(
          { error: `Failed to recalculate commission: ${calcError.message}` },
          { status: 400 }
        );
      }
    }

    // Handle settlement status change
    if (settlement_status !== undefined && settlement_status !== currentOrder.settlement_status) {
      const validSettlementStatuses = ["pending", "settled", "refunded", "cancelled"];
      
      if (!validSettlementStatuses.includes(settlement_status)) {
        return NextResponse.json({ error: "Invalid settlement status" }, { status: 400 });
      }

      updateData.settlement_status = settlement_status;
      changes.settlement_status = {
        from: currentOrder.settlement_status ?? null,
        to: settlement_status,
      };
    }

    // Handle payout reference
    if (payout_reference !== undefined && payout_reference !== currentOrder.payout_reference) {
      updateData.payout_reference = payout_reference || null;
      changes.payout_reference = {
        from: currentOrder.payout_reference ?? null,
        to: payout_reference || null,
      };
    }

    // Handle settlement details with payment method validation
    const isCOD = currentOrder.payment_method_at_order_time === "cod" || 
                  currentOrder.payment_method_at_order_time === "cash_on_delivery";
    
    // Validate settlement amount based on payment method
    if (settlement_amount !== undefined && settlement_amount !== null) {
      const expectedAmount = isCOD 
        ? (currentOrder.commission_amount || 0)  // COD: Vendor owes commission to admin
        : (currentOrder.vendor_payable || 0);     // Online: Admin owes vendor payable
      
      // Allow some tolerance (±1%) for rounding differences
      const tolerance = expectedAmount * 0.01;
      const minAmount = expectedAmount - tolerance;
      const maxAmount = expectedAmount + tolerance;
      
      if (settlement_amount < minAmount || settlement_amount > maxAmount) {
        const expectedDisplay = formatCurrency(expectedAmount);
        const direction = isCOD
          ? `Vendor should pay commission of ${expectedDisplay} to admin (legacy COD).`
          : `Vendor payable: admin pays this amount to vendor (Razorpay order).`;
        return NextResponse.json({
          error: `Invalid settlement amount. Expected: ${expectedDisplay}. ${direction}`,
        }, { status: 400 });
      }
    }

    // Store transaction type and settlement notes in admin_notes with structured format
    if (settlement_transaction_type !== undefined || settlement_notes !== undefined || settlement_amount !== undefined) {
      // Build settlement note (append to existing admin_notes)
      const settlementDetails: string[] = [];
      if (settlement_amount !== undefined) {
        settlementDetails.push(`Amount: ₹${settlement_amount.toFixed(2)}`);
      }
      if (settlement_transaction_type) {
        settlementDetails.push(`Type: ${settlement_transaction_type.toUpperCase()}`);
      }
      if (payout_reference) {
        settlementDetails.push(`Ref: ${payout_reference}`);
      }
      if (settlement_notes) {
        settlementDetails.push(`Notes: ${settlement_notes}`);
      }
      
      // Append settlement details to admin_notes with timestamp
      const timestamp = new Date().toISOString();
      const settlementNote = `\n\n[SETTLEMENT ${timestamp}] ${settlementDetails.join(" | ")}`;
      const updatedAdminNotes = (currentOrder.admin_notes || "") + settlementNote;
      updateData.admin_notes = updatedAdminNotes;
      
      // Track in changes
      if (settlement_amount !== undefined || settlement_transaction_type || settlement_notes) {
        changes.settlement_details = {
          from: null,
          to: {
            amount: settlement_amount,
            transaction_type: settlement_transaction_type,
            reference: payout_reference,
            notes: settlement_notes,
            payment_method: currentOrder.payment_method_at_order_time,
            direction: isCOD ? "vendor_to_admin" : "admin_to_vendor",
          },
        };
      }
    }

    // Update order
    const { data: order, error } = await supabase
      .from("orders")
      .update(updateData)
      .eq("id", id)
      .select(`
        *,
        vendor:vendors!orders_vendor_id_fkey(
          id,
          store_name,
          email
        ),
        customer:users!orders_customer_id_fkey(
          id,
          full_name,
          email
        )
      `)
      .single();

    if (error) {
      console.error("Order update error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log audit event (non-blocking)
    if (Object.keys(changes).length > 0) {
      // Determine action type (priority: commission > settlement > status > notes)
      let action: OrderAuditAction = "order_notes_updated";
      if (changes.commission_amount || changes.vendor_payable || changes.commission_rate) {
        action = "commission_recalculated";
      } else if (changes.settlement_status) {
        action = "settlement_status_changed";
      } else if (changes.status) {
        action = "order_status_updated";
      } else if (changes.admin_notes) {
        action = "order_notes_updated";
      }

      // Get updated values for metadata (use new values if commission was recalculated)
      const finalCommissionAmount = updateData.commission_amount ?? currentOrder.commission_amount ?? 0;
      const finalVendorPayable = updateData.vendor_payable ?? currentOrder.vendor_payable ?? 0;

      // Log audit event
      await logOrderAuditEvent(
        auth.user.id,
        action,
        id,
        changes,
        request,
        {
          order_number: currentOrder.order_number,
          vendor_id: currentOrder.vendor_id,
          customer_id: currentOrder.customer_id,
          total_amount: currentOrder.total_amount,
          commission_amount: finalCommissionAmount,
          vendor_payable: finalVendorPayable,
          settlement_id: currentOrder.settlement_id,
        }
      );
    }

    // Send status update email to customer if status changed (non-blocking)
    if (status && status !== currentOrder.status) {
      console.log(`[AdminAPI] Status changed from ${currentOrder.status} to ${status}. Triggering email...`);
      
      (async () => {
        try {
          const targetEmail = order?.customer?.email;
          
          if (!targetEmail) {
            console.warn(`[Email] No destination email found for order ${id}. Status: ${status}. Customer object:`, order?.customer);
            return;
          }

          // Fetch order items for email
          const { data: orderItems } = await supabase
            .from("order_items")
            .select("product_name, variant_name, quantity, unit_price, total_price")
            .eq("order_id", id);

          // Get shipping address from order's JSONB field or from addresses table
          let shippingAddr = null;
          if (order.shipping_address_id) {
            const { data: addrData, error: shippingError } = await supabase
              .from("addresses")
              .select("*")
              .eq("id", order.shipping_address_id)
              .single();
            
            if (shippingError) {
              console.error(`[Email] Failed to fetch shipping address for order ${id}:`, shippingError);
            } else {
              shippingAddr = addrData;
            }
          }

          const emailData: OrderEmailData = {
            orderNumber: order.order_number || id,
            customerName: order.customer?.full_name || "Customer",
            customerEmail: targetEmail,
            orderDate: new Date(order.created_at).toLocaleDateString("en-IN", {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
            totalAmount: Number(order.total_amount),
            items: (orderItems || []).map((item: any) => ({
              productName: item.product_name,
              variantName: item.variant_name || undefined,
              quantity: item.quantity,
              unitPrice: Number(item.unit_price),
              totalPrice: Number(item.total_price),
            })),
            shippingAddress: {
              fullName: shippingAddr?.full_name || (order.shipping_address as any)?.full_name || order.customer?.full_name || "Customer",
              addressLine1: shippingAddr?.address_line1 || (order.shipping_address as any)?.address_line1 || "",
              addressLine2: shippingAddr?.address_line2 || (order.shipping_address as any)?.address_line2 || "",
              city: shippingAddr?.city || (order.shipping_address as any)?.city || "",
              state: shippingAddr?.state || (order.shipping_address as any)?.state || "",
              pincode: shippingAddr?.pincode || (order.shipping_address as any)?.pincode || "",
              country: shippingAddr?.country || (order.shipping_address as any)?.country || "India",
              phone: shippingAddr?.phone || (order.shipping_address as any)?.phone || "",
            },
            trackingNumber: order.tracking_number || undefined,
            trackingUrl: order.tracking_url || undefined,
            courierPartner: order.courier_partner_name || undefined,
            awbId: order.awb_id || undefined,
            estimatedDeliveryDate: order.estimated_delivery_date
              ? new Date(order.estimated_delivery_date).toLocaleDateString("en-IN", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : undefined,
          };

          console.log(`[Email] Sending status update (${status}) email to ${targetEmail} for order ${id}`);
          const emailResult = await sendOrderStatusUpdateEmail(emailData, status);
          console.log(`[Email] Status update email result for ${id}:`, emailResult);
        } catch (emailError) {
          console.error(`[Admin PATCH /api/orders/${id}] Error in email async block:`, emailError);
        }
      })();
    }

    return NextResponse.json({ success: true, order });
  } catch (error: any) {
    console.error("Order update API error:", error);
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
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Get order details before deletion (for audit log)
    const { data: orderData, error: fetchError } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        customer_id,
        vendor_id,
        status,
        total_amount,
        commission_amount,
        vendor_payable,
        settlement_id
      `)
      .eq("id", id)
      .single();

    if (fetchError || !orderData) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Delete order (order_items and payments will be deleted via CASCADE)
    const { error: deleteError } = await supabase
      .from("orders")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("Order deletion error:", deleteError);
      return NextResponse.json({ error: deleteError.message || "Failed to delete order" }, { status: 500 });
    }

    // Log audit event (non-blocking)
    try {
      await logOrderAuditEvent(
        auth.user.id,
        "order_deleted",
        id,
        {
          status: { from: orderData.status, to: "deleted" },
        },
        request,
        {
          order_number: orderData.order_number,
          vendor_id: orderData.vendor_id,
          customer_id: orderData.customer_id,
          total_amount: orderData.total_amount,
          commission_amount: orderData.commission_amount ?? undefined,
          vendor_payable: orderData.vendor_payable ?? undefined,
          settlement_id: orderData.settlement_id,
        }
      );
    } catch (auditError) {
      // Non-blocking: Continue even if audit logging fails
      console.error("Failed to log order deletion audit:", auditError);
    }

    return NextResponse.json({ 
      success: true, 
      message: `Order ${orderData.order_number} deleted successfully` 
    });
  } catch (error: any) {
    console.error("Order deletion API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}