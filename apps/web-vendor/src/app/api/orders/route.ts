/**
 * Orders API
 * GET /api/orders - List vendor's orders with filters and pagination
 */

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getVendorId } from "@/lib/api/auth";

/**
 * Valid order status values
 */
const VALID_ORDER_STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "returned",
    "refunded",
];

/**
 * List vendor's orders with filters
 */
export async function GET(request: NextRequest) {
    try {
        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);
        
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Parse query params
        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");
        const search = searchParams.get("search");
        const dateFrom = searchParams.get("date_from");
        const dateTo = searchParams.get("date_to");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);

        // Build query - optimized to fetch only essential fields
        let query = supabase
            .from("orders")
            .select(
                `
                id,
                order_number,
                status,
                total_amount,
                subtotal,
                tax_amount,
                shipping_amount,
                discount_amount,
                commission_amount,
                estimated_delivery_date,
                shipped_at,
                delivered_at,
                tracking_number,
                tracking_url,
                courier_partner_name,
                awb_id,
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
                    return_reason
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
                    landmark,
                    city,
                    state,
                    pincode,
                    country
                )
            `,
                { count: "exact" }
            )
            .eq("vendor_id", vendorId)
            .order("created_at", { ascending: false });

        // Apply status filter
        if (status && VALID_ORDER_STATUSES.includes(status)) {
            query = query.eq("status", status);
        }

        // Apply search filter (order number or customer name/email)
        if (search) {
            query = query.or(`order_number.ilike.%${search}%`);
        }

        // Apply date range filters
        if (dateFrom) {
            query = query.gte("created_at", dateFrom);
        }
        if (dateTo) {
            // Add 1 day to include the end date fully
            const endDate = new Date(dateTo);
            endDate.setDate(endDate.getDate() + 1);
            query = query.lt("created_at", endDate.toISOString());
        }

        // Pagination
        const from = (page - 1) * limit;
        query = query.range(from, from + limit - 1);

        const { data: orders, count, error } = await query;

        if (error) {
            console.error("Orders fetch error:", error);
            return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
        }

        // Calculate items count for each order
        const ordersWithItemsCount = orders?.map((order) => ({
            ...order,
            items_count: order.order_items?.length || 0,
        }));

        return NextResponse.json({
            orders: ordersWithItemsCount || [],
            pagination: {
                page,
                limit,
                total: count || 0,
                totalPages: Math.ceil((count || 0) / limit),
            },
        });
    } catch (error) {
        console.error("Orders API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
