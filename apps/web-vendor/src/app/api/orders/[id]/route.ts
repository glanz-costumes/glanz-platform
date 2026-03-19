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

        // Full select with all optional fields
        const fullSelect = `
            id,
            order_number,
            customer_id,
            vendor_id,
            status,
            total_amount,
            subtotal,
            tax_amount,
            shipping_amount,
            discount_amount,
            commission_amount,
            vendor_payable,
            shipping_address_id,
            shipping_address,
            estimated_delivery_date,
            shipped_at,
            delivered_at,
            tracking_number,
            tracking_url,
            courier_partner_name,
            awb_id,
            customer_notes,
            vendor_notes,
            admin_notes,
            created_at,
            updated_at,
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
                created_at,
                variant:product_variants (
                    color:product_colors ( 
                        color_name,
                        product_color_images ( image_url, sort_order )
                    ),
                    size:product_sizes ( size_name )
                )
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
            ),
            coupon:coupons(id, code, name, discount_value, discount_type)
        `;

        // Minimal fallback for older schema
        const minimalSelect = `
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
                created_at,
                variant:product_variants (
                    color:product_colors ( 
                        color_name,
                        product_color_images ( image_url, sort_order )
                    ),
                    size:product_sizes ( size_name )
                )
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
        `;

        // Try with full select first
        let { data: order, error } = await supabase
            .from("orders")
            .select(fullSelect)
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .single();

        // If that fails with schema drift, try minimal select
        if (error) {
            const errorMessage = `${error.message || ""} ${error.details || ""}`.toLowerCase();
            if (errorMessage.includes("column") || errorMessage.includes("does not exist")) {
                console.warn("[Orders Detail] Schema drift detected, retrying with minimal select:", error.message);
                const minimalResult = await supabase
                    .from("orders")
                    .select(minimalSelect)
                    .eq("id", id)
                    .eq("vendor_id", vendorId)
                    .single();

                order = minimalResult.data as any;
                error = minimalResult.error;
            }
        }

        if (error || !order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Post-process order items to ensure color-specific images are used
        const processedItems = (order.order_items || []).map((item: any) => {
            const colorImages = item.variant?.color?.product_color_images;
            if (colorImages && colorImages.length > 0) {
                // Sort by sort_order and take the first one
                const sortedImages = [...colorImages].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
                return {
                    ...item,
                    product_image_url: sortedImages[0].image_url || item.product_image_url
                };
            }
            return item;
        });

        return NextResponse.json({ 
            order: {
                ...order,
                order_items: processedItems
            } 
        });
    } catch (error) {
        console.error("[Orders Detail] Unexpected error:", error);
        return NextResponse.json({ 
            error: "Internal server error",
            details: error instanceof Error ? error.message : String(error)
        }, { status: 500 });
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
            weight,
            delivery_station,
            sector,
            sort_zone,
            label_size,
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
        if (weight !== undefined) {
            updates.weight = weight !== null ? Number(weight) : null;
        }
        if (delivery_station !== undefined) {
            updates.delivery_station = delivery_station || null;
        }
        if (sector !== undefined) {
            updates.sector = sector || null;
        }
        if (sort_zone !== undefined) {
            updates.sort_zone = sort_zone || null;
        }
        if (label_size !== undefined) {
            updates.label_size = label_size || null;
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
                    is_returned,
                    variant:product_variants (
                        color:product_colors ( 
                            color_name,
                            product_color_images ( image_url, sort_order )
                        )
                    )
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
            console.log(`[OrderAPI] Status changed from ${currentOrder.status} to ${status}. Triggering email...`);
            
            // Don't await - send email asynchronously to not block the response
            (async () => {
                try {
                    const adminClient = createAdminClient();
                    
                    // Fetch customer data for reliable email information
                    const { data: customerData, error: customerError } = await adminClient
                        .from("users")
                        .select("email, full_name")
                        .eq("id", updatedOrder.customer_id)
                        .single();

                    if (customerError) {
                        console.error(`[Email] Failed to fetch customer data for order ${id}:`, customerError);
                    }

                    // Get shipping address from order's snapshot or addresses table
                    let shippingAddr = null;
                    if (updatedOrder.shipping_address_id) {
                        const { data: addr, error: addrError } = await adminClient
                            .from("addresses")
                            .select("*")
                            .eq("id", updatedOrder.shipping_address_id)
                            .single();
                        
                        if (addrError) {
                            console.error(`[Email] Failed to fetch address record for order ${id}:`, addrError);
                        } else {
                            shippingAddr = addr;
                        }
                    }

                    const targetEmail = customerData?.email || updatedOrder.customer?.email;
                    
                    if (targetEmail) {
                        const emailData: OrderEmailData = {
                            orderNumber: updatedOrder.order_number,
                            customerName: customerData?.full_name || updatedOrder.customer?.full_name || "Customer",
                            customerEmail: targetEmail,
                            orderDate: new Date(updatedOrder.created_at).toLocaleDateString("en-IN", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                            }),
                            totalAmount: Number(updatedOrder.total_amount),
                            items: updatedOrder.order_items?.map((item: any) => ({
                                productName: item.product_name,
                                variantName: item.variant_name || undefined,
                                quantity: item.quantity,
                                unitPrice: Number(item.unit_price),
                                totalPrice: Number(item.total_price),
                            })) || [],
                            shippingAddress: {
                                fullName: shippingAddr?.full_name || (updatedOrder.shipping_address as any)?.full_name || updatedOrder.customer?.full_name || "Customer",
                                addressLine1: shippingAddr?.address_line1 || (updatedOrder.shipping_address as any)?.address_line1 || "",
                                addressLine2: shippingAddr?.address_line2 || (updatedOrder.shipping_address as any)?.address_line2 || "",
                                city: shippingAddr?.city || (updatedOrder.shipping_address as any)?.city || "",
                                state: shippingAddr?.state || (updatedOrder.shipping_address as any)?.state || "",
                                pincode: shippingAddr?.pincode || (updatedOrder.shipping_address as any)?.pincode || "",
                                country: shippingAddr?.country || (updatedOrder.shipping_address as any)?.country || "India",
                                phone: shippingAddr?.phone || (updatedOrder.shipping_address as any)?.phone || "",
                            },
                            trackingNumber: updatedOrder.tracking_number || undefined,
                            trackingUrl: updatedOrder.tracking_url || undefined,
                            courierPartner: updatedOrder.courier_partner_name || undefined,
                            awbId: updatedOrder.awb_id || undefined,
                            estimatedDeliveryDate: updatedOrder.estimated_delivery_date
                                ? new Date(updatedOrder.estimated_delivery_date).toLocaleDateString("en-IN", {
                                      year: "numeric",
                                      month: "long",
                                      day: "numeric",
                                  })
                                : undefined,
                        };

                        console.log(`[Email] Sending status update (${status}) email to ${targetEmail} for order ${id}`);
                        const emailResult = await sendOrderStatusUpdateEmail(emailData, status);
                        console.log(`[Email] Status update email result for ${id}:`, emailResult);
                    } else {
                        console.warn(`[Email] No destination email found for order ${id}. Status: ${status}`);
                    }
                } catch (emailError) {
                    console.error(`[PATCH /api/orders/${id}] Error sending status update email:`, emailError);
                }
            })();
        }

        // Post-process order items to ensure color-specific images are used
        const processedItems = updatedOrder.order_items.map((item: any) => {
            const colorImages = item.variant?.color?.product_color_images;
            if (colorImages && colorImages.length > 0) {
                const sortedImages = [...colorImages].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
                return {
                    ...item,
                    product_image_url: sortedImages[0].image_url || item.product_image_url
                };
            }
            return item;
        });

        return NextResponse.json({
            success: true,
            order: {
                ...updatedOrder,
                order_items: processedItems
            },
        });
    } catch (error) {
        console.error("Order update error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
