/**
 * Single Order API
 * GET /api/orders/[id] - Get single order with full details
 * PATCH /api/orders/[id] - Update order status, tracking, notes
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Create admin client for server-side operations
function createAdminClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    return createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}

/**
 * Get vendor ID from authenticated user via vendor_members
 */
async function getVendorId(supabase: ReturnType<typeof createAdminClient>, userId: string) {
    // First check vendor_members (for all team members including owner)
    const { data: membership, error: membershipError } = await supabase
        .from("vendor_members")
        .select("vendor_id")
        .eq("user_id", userId)
        .maybeSingle(); // Use maybeSingle() to avoid errors when no rows found

    if (membership && !membershipError) return membership.vendor_id;

    // Fallback: check if user is vendor owner directly (legacy support)
    const { data: vendor, error: vendorError } = await supabase
        .from("vendors")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle(); // Use maybeSingle() to avoid errors when no rows found

    return vendor?.id || null;
}

/**
 * Valid status transitions
 */
const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered", "returned"],
    delivered: ["returned"],
    cancelled: [], // Terminal state
    returned: ["refunded"],
    refunded: [], // Terminal state
};

/**
 * Validate if a status transition is allowed
 */
function isValidStatusTransition(currentStatus: string, newStatus: string): boolean {
    const validNextStatuses = VALID_STATUS_TRANSITIONS[currentStatus] || [];
    return validNextStatuses.includes(newStatus);
}

/**
 * Get single order with all relations
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const supabase = createAdminClient();
        const { id } = await params;

        // Auth check
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.substring(7);
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Fetch order with all relations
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
        const supabase = createAdminClient();
        const { id } = await params;

        // Auth check
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.substring(7);
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor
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
                        error: `Invalid status transition from '${currentOrder.status}' to '${status}'`,
                    },
                    { status: 400 }
                );
            }

            // Validate tracking number is provided when shipping
            if (status === "shipped" && !tracking_number && !currentOrder.tracking_number) {
                return NextResponse.json(
                    { error: "Tracking number is required when marking order as shipped" },
                    { status: 400 }
                );
            }

            updates.status = status;

            // Auto-set timestamps based on status
            if (status === "shipped" && !shipped_at) {
                updates.shipped_at = new Date().toISOString();
            }
            if (status === "delivered" && !delivered_at) {
                updates.delivered_at = new Date().toISOString();
            }
        }

        // Handle other updates
        if (tracking_number !== undefined) {
            updates.tracking_number = tracking_number;
        }
        if (tracking_url !== undefined) {
            updates.tracking_url = tracking_url;
        }
        if (estimated_delivery_date !== undefined) {
            updates.estimated_delivery_date = estimated_delivery_date;
        }
        if (vendor_notes !== undefined) {
            updates.vendor_notes = vendor_notes;
        }
        if (shipped_at !== undefined) {
            updates.shipped_at = shipped_at;
        }
        if (delivered_at !== undefined) {
            updates.delivered_at = delivered_at;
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

        return NextResponse.json({
            success: true,
            order: updatedOrder,
        });
    } catch (error) {
        console.error("Order update error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
