/**
 * Orders API
 * GET /api/orders - List vendor's orders with filters and pagination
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
        const supabase = createAdminClient();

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

        // Parse query params
        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");
        const search = searchParams.get("search");
        const dateFrom = searchParams.get("date_from");
        const dateTo = searchParams.get("date_to");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);

        // Build query
        let query = supabase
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
