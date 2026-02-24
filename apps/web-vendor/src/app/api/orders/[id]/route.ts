/**
 * Single Order API
 * GET /api/orders/[id] - Get single order with full details
 * PATCH /api/orders/[id] - Update order status, tracking, notes
 */

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getVendorId } from "@/lib/api/auth";
import { createAdminClient } from "@glanz/supabase-client";
import { isValidStatusTransition, VALID_STATUS_TRANSITIONS } from "@/domain/orders";
import { sendOrderStatusUpdateEmail, type OrderEmailData } from "@glanz/email";

/**
 * Get single order with all relations
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        
        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);
        
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Fetch order with all relations - optimized to fetch only essential fields
        const { data: order, error } = await supabase
            .from("orders")
            .select(
                `
                *,
                order_items (
                    id,
                    product_id,
                    variant_id,
                    product_name,
                    variant_name,
                    product_image_url,
                    unit_price,
                    quantity,
                    total_price,
                    is_returned,
                    returned_at,
                    return_reason,
                    created_at
                ),
                payments (
                    id,
                    amount,
                    status,
                    gateway,
                    gateway_payment_id,
                    gateway_order_id,
                    transaction_id,
                    receipt_url,
                    failure_reason,
                    refund_amount,
                    refund_reason,
                    refunded_at,
                    paid_at,
                    created_at
                ),
                customer:users!orders_customer_id_fkey (
                    id,
                    full_name,
                    email,
                    phone,
                    avatar_url
                ),
                shipping_address:addresses!orders_shipping_address_id_fkey (
                    id,
                    full_name,
                    phone,
                    address_line1,
                    address_line2,
                    landmark,
                    city,
                    state,
                    pincode,
                    country
                )
            `
            )
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .single();

        if (error || !order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        return NextResponse.json({ order });
    } catch (error) {
        console.error("Order fetch error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

/**
 * Update order (status, tracking, notes)
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        
        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);
        
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Get current order
        const { data: currentOrder, error: fetchError } = await supabase
            .from("orders")
            .select("*")
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .single();

        if (fetchError || !currentOrder) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Parse request body
        const body = await request.json();
        const {
            status,
            tracking_number,
            tracking_url,
            estimated_delivery_date,
            vendor_notes,
            shipped_at,
            delivered_at,
            courier_partner_name,
            awb_id,
            courier_notes,
        } = body;

        // Build update object
        const updates: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
        };

        // Handle status update
        if (status && status !== currentOrder.status) {
            // Validate status transition
            if (!isValidStatusTransition(currentOrder.status, status)) {
                return NextResponse.json(
                    {
                        error: `Invalid status transition from '${currentOrder.status}' to '${status}'. Valid transitions: ${VALID_STATUS_TRANSITIONS[currentOrder.status]?.join(", ") || "none"}`,
                    },
                    { status: 400 }
                );
            }

            // Validate tracking number is provided when shipping
            if (status === "shipped" && !tracking_number && !currentOrder.tracking_number && !awb_id && !currentOrder.awb_id) {
                return NextResponse.json(
                    { error: "Tracking number or AWB ID is required when marking order as shipped" },
                    { status: 400 }
                );
            }

            updates.status = status;

            // Auto-set timestamps based on status (only if not already set)
            const now = new Date().toISOString();
            if (status === "shipped" && !currentOrder.shipped_at && !shipped_at) {
                updates.shipped_at = now;
            }
            if (status === "delivered" && !currentOrder.delivered_at && !delivered_at) {
                updates.delivered_at = now;
            }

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
                        const keyId = process.env.RAZORPAY_KEY_ID;
                        const keySecret = process.env.RAZORPAY_KEY_SECRET;
                        
                        if (keyId && keySecret) {
                            const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
                            await fetch(`https://api.razorpay.com/v1/payment_links/${payments.gateway_order_id}/cancel`, {
                                method: "POST",
                                headers: {
                                    Authorization: `Basic ${auth}`,
                                    "Content-Type": "application/json",
                                },
                            });
                            console.log(`[Vendor Order Cancelled] Razorpay payment link ${payments.gateway_order_id} cancellation requested for order ${id}`);
                        }
                    }
                } catch (cancelError) {
                    console.error("Failed to cancel Razorpay payment link in vendor API:", cancelError);
                }
            }
        }

        // Handle tracking information
        if (tracking_number !== undefined) {
            updates.tracking_number = tracking_number || null;
        }
        if (tracking_url !== undefined) {
            updates.tracking_url = tracking_url || null;
        }
        if (awb_id !== undefined) {
            updates.awb_id = awb_id || null;
        }
        if (courier_partner_name !== undefined) {
            updates.courier_partner_name = courier_partner_name || null;
        }
        if (courier_notes !== undefined) {
            updates.courier_notes = courier_notes || null;
        }

        // Handle other updates
        if (estimated_delivery_date !== undefined) {
            updates.estimated_delivery_date = estimated_delivery_date || null;
        }
        if (vendor_notes !== undefined) {
            updates.vendor_notes = vendor_notes || null;
        }
        if (shipped_at !== undefined) {
            updates.shipped_at = shipped_at || null;
        }
        if (delivered_at !== undefined) {
            updates.delivered_at = delivered_at || null;
        }

        // Update order
        const { data: updatedOrder, error: updateError } = await supabase
            .from("orders")
            .update(updates)
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .select(
                `
                *,
                order_items (
                    id,
                    product_id,
                    variant_id,
                    product_name,
                    variant_name,
                    product_image_url,
                    unit_price,
                    quantity,
                    total_price,
                    is_returned
                ),
                payments (
                    id,
                    amount,
                    status,
                    gateway,
                    transaction_id,
                    paid_at
                ),
                customer:users!orders_customer_id_fkey (
                    id,
                    full_name,
                    email,
                    phone
                ),
                shipping_address:addresses!orders_shipping_address_id_fkey (
                    id,
                    full_name,
                    phone,
                    address_line1,
                    address_line2,
                    city,
                    state,
                    pincode,
                    country
                )
            `
            )
            .single();

        if (updateError) {
            console.error("Order update error:", updateError);
            return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
        }

        // Send status update email if status changed (non-blocking - fire and forget)
        if (status && status !== currentOrder.status) {
            // Don't await - send email asynchronously to not block the response
            (async () => {
                try {
                    const adminClient = createAdminClient();
                    
                    // Fetch customer and shipping address for email
                    const { data: customerData } = await adminClient
                        .from("users")
                        .select("email, full_name")
                        .eq("id", updatedOrder.customer_id)
                        .single();

                    const { data: addressData } = await adminClient
                        .from("addresses")
                        .select("*")
                        .eq("id", updatedOrder.shipping_address_id)
                        .single();

                    if (customerData?.email) {
                        const emailData: OrderEmailData = {
                            orderNumber: updatedOrder.order_number,
                            customerName: customerData.full_name || "Customer",
                            customerEmail: customerData.email,
                            orderDate: new Date(updatedOrder.created_at).toLocaleDateString("en-IN", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                            }),
                            totalAmount: updatedOrder.total_amount,
                            items: updatedOrder.order_items?.map((item: { product_name?: string; variant_name?: string; quantity?: number; unit_price?: unknown; total_price?: unknown }) => ({
                                productName: item.product_name,
                                variantName: item.variant_name || undefined,
                                quantity: item.quantity,
                                unitPrice: parseFloat(String(item.unit_price ?? 0)),
                                totalPrice: parseFloat(String(item.total_price ?? 0)),
                            })) || [],
                            shippingAddress: addressData
                                ? {
                                      fullName: addressData.full_name,
                                      phone: addressData.phone,
                                      addressLine1: addressData.address_line1,
                                      addressLine2: addressData.address_line2 || undefined,
                                      landmark: addressData.landmark || undefined,
                                      city: addressData.city,
                                      state: addressData.state,
                                      pincode: addressData.pincode,
                                      country: addressData.country,
                                  }
                                : {
                                      fullName: "N/A",
                                      phone: "N/A",
                                      addressLine1: "N/A",
                                      city: "N/A",
                                      state: "N/A",
                                      pincode: "N/A",
                                      country: "N/A",
                                  },
                            trackingNumber: updatedOrder.tracking_number || undefined,
                            trackingUrl: updatedOrder.tracking_url || undefined,
                            estimatedDeliveryDate: updatedOrder.estimated_delivery_date
                                ? new Date(updatedOrder.estimated_delivery_date).toLocaleDateString("en-IN", {
                                      year: "numeric",
                                      month: "long",
                                      day: "numeric",
                                  })
                                : undefined,
                        };

                        const emailResult = await sendOrderStatusUpdateEmail(emailData, status);
                        if (emailResult.success) {
                            console.log(`[PATCH /api/orders/${id}] Status update email sent successfully for status: ${status}`);
                        } else {
                            console.error(`[PATCH /api/orders/${id}] Failed to send status update email:`, emailResult.error);
                        }
                    }
                } catch (emailError) {
                    console.error(`[PATCH /api/orders/${id}] Error sending status update email:`, emailError);
                }
            })();
        }

        return NextResponse.json({
            success: true,
            order: updatedOrder,
        });
    } catch (error) {
        console.error("Order update error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
