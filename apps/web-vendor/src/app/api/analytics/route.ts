/**
 * Analytics API
 * GET /api/analytics - Get vendor analytics data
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
 * Get date range based on period
 */
function getDateRange(period: string, startDate?: string, endDate?: string) {
    const now = new Date();
    let start: Date;
    let end: Date = now;

    switch (period) {
        case "today":
            start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
        case "week":
            start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
        case "month":
            start = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
        case "year":
            start = new Date(now.getFullYear(), 0, 1);
            break;
        case "custom":
            start = startDate ? new Date(startDate) : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            end = endDate ? new Date(endDate) : now;
            break;
        case "all":
        default:
            // 1 year ago for "all" to limit data
            start = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
            break;
    }

    return { start, end };
}

/**
 * Get previous period for comparison
 */
function getPreviousPeriod(start: Date, end: Date) {
    const duration = end.getTime() - start.getTime();
    const prevEnd = new Date(start.getTime() - 1);
    const prevStart = new Date(prevEnd.getTime() - duration);
    return { prevStart, prevEnd };
}

/**
 * Get analytics data for vendor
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
        const period = searchParams.get("period") || "month";
        const startDate = searchParams.get("start_date") || undefined;
        const endDate = searchParams.get("end_date") || undefined;

        // Get date ranges
        const { start, end } = getDateRange(period, startDate, endDate);
        const { prevStart, prevEnd } = getPreviousPeriod(start, end);

        // Fetch current period orders
        const { data: currentOrders, error: ordersError } = await supabase
            .from("orders")
            .select("id, status, total_amount, subtotal, created_at")
            .eq("vendor_id", vendorId)
            .gte("created_at", start.toISOString())
            .lte("created_at", end.toISOString());

        if (ordersError) {
            console.error("Orders fetch error:", ordersError);
            return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 });
        }

        // Fetch previous period orders for comparison
        const { data: previousOrders } = await supabase
            .from("orders")
            .select("id, total_amount")
            .eq("vendor_id", vendorId)
            .gte("created_at", prevStart.toISOString())
            .lte("created_at", prevEnd.toISOString());

        // Fetch all-time orders for total metrics
        const { data: allOrders } = await supabase
            .from("orders")
            .select("id, total_amount")
            .eq("vendor_id", vendorId);

        // Calculate sales summary
        const orders = currentOrders || [];
        const prevOrders = previousOrders || [];
        const totalOrders = allOrders || [];

        const totalOrdersCount = totalOrders.length;
        const totalRevenue = totalOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
        const ordersThisPeriod = orders.length;
        const revenueThisPeriod = orders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
        const prevOrdersCount = prevOrders.length;
        const prevRevenue = prevOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);

        // Calculate growth percentages
        const ordersGrowth =
            prevOrdersCount > 0 ? ((ordersThisPeriod - prevOrdersCount) / prevOrdersCount) * 100 : 0;
        const revenueGrowth =
            prevRevenue > 0 ? ((revenueThisPeriod - prevRevenue) / prevRevenue) * 100 : 0;
        const averageOrderValue = ordersThisPeriod > 0 ? revenueThisPeriod / ordersThisPeriod : 0;

        const salesSummary = {
            totalOrders: totalOrdersCount,
            totalRevenue,
            averageOrderValue,
            ordersThisPeriod,
            revenueThisPeriod,
            ordersGrowth: Math.round(ordersGrowth * 10) / 10,
            revenueGrowth: Math.round(revenueGrowth * 10) / 10,
        };

        // Calculate revenue trends (daily)
        const dailyRevenueMap = new Map<string, { revenue: number; orders: number }>();

        orders.forEach((order) => {
            const date = new Date(order.created_at).toISOString().split("T")[0];
            const existing = dailyRevenueMap.get(date) || { revenue: 0, orders: 0 };
            dailyRevenueMap.set(date, {
                revenue: existing.revenue + (order.total_amount || 0),
                orders: existing.orders + 1,
            });
        });

        // Fill in missing dates
        const revenueTrends: Array<{ date: string; revenue: number; orders: number }> = [];
        const currentDate = new Date(start);
        while (currentDate <= end) {
            const dateStr = currentDate.toISOString().split("T")[0];
            const dayData = dailyRevenueMap.get(dateStr) || { revenue: 0, orders: 0 };
            revenueTrends.push({
                date: dateStr,
                revenue: dayData.revenue,
                orders: dayData.orders,
            });
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // Fetch product performance
        const { data: orderItems } = await supabase
            .from("order_items")
            .select(
                `
                product_id,
                product_name,
                quantity,
                total_price,
                orders!inner(vendor_id, created_at)
            `
            )
            .eq("orders.vendor_id", vendorId)
            .gte("orders.created_at", start.toISOString())
            .lte("orders.created_at", end.toISOString());

        // Aggregate product performance
        const productMap = new Map<
            string,
            { product_id: string; product_name: string; totalOrders: number; totalRevenue: number; totalQuantity: number }
        >();

        (orderItems || []).forEach((item) => {
            const existing = productMap.get(item.product_id) || {
                product_id: item.product_id,
                product_name: item.product_name,
                totalOrders: 0,
                totalRevenue: 0,
                totalQuantity: 0,
            };
            productMap.set(item.product_id, {
                ...existing,
                totalOrders: existing.totalOrders + 1,
                totalRevenue: existing.totalRevenue + (item.total_price || 0),
                totalQuantity: existing.totalQuantity + (item.quantity || 0),
            });
        });

        const productPerformance = Array.from(productMap.values())
            .sort((a, b) => b.totalRevenue - a.totalRevenue)
            .slice(0, 10);

        // Calculate status breakdown
        const statusMap = new Map<string, { count: number; revenue: number }>();

        orders.forEach((order) => {
            const existing = statusMap.get(order.status) || { count: 0, revenue: 0 };
            statusMap.set(order.status, {
                count: existing.count + 1,
                revenue: existing.revenue + (order.total_amount || 0),
            });
        });

        const statusBreakdown = Array.from(statusMap.entries()).map(([status, data]) => ({
            status,
            count: data.count,
            revenue: data.revenue,
        }));

        return NextResponse.json({
            salesSummary,
            revenueTrends,
            productPerformance,
            statusBreakdown,
            period: {
                start: start.toISOString(),
                end: end.toISOString(),
            },
        });
    } catch (error) {
        console.error("Analytics API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
