/**
 * TanStack Query hooks for Dashboard
 * Provides optimized data fetching with parallel queries
 */

import { useQuery } from "@tanstack/react-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { createBrowserClient } from "@glanz/supabase-client";

export type DashboardRangePreset = "today" | "yesterday" | "this_week" | "this_month" | "custom";

export interface DashboardDateRange {
    preset: DashboardRangePreset;
    from?: string;
    to?: string;
}

export const dashboardKeys = {
    all: ["dashboard"] as const,
    stats: (vendorId: string, range: DashboardDateRange) => [...dashboardKeys.all, "stats", vendorId, range] as const,
};

interface DashboardStats {
    totalProducts: number;
    activeProducts: number;
    totalOrders: number;
    pendingOrders: number;
    totalRevenue: number;
    totalCommission: number;
    revenueAfterCommission: number;
}

interface RecentOrder {
    id: string;
    order_number: string;
    status: string;
    total_amount: number;
    created_at: string;
}

interface DashboardData {
    stats: DashboardStats;
    recentOrders: RecentOrder[];
    revenueSeries: Array<{ dateLabel: string; value: number }>;
}

function getRangeBounds(range: DashboardDateRange): { fromISO?: string; toISO?: string } {
    const now = new Date();

    const startOfDay = (date: Date) => {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        return d;
    };

    const endOfDay = (date: Date) => {
        const d = new Date(date);
        d.setHours(23, 59, 59, 999);
        return d;
    };

    if (range.preset === "custom") {
        if (!range.from || !range.to) return {};

        const fromDate = startOfDay(new Date(range.from));
        const toDate = endOfDay(new Date(range.to));
        return {
            fromISO: fromDate.toISOString(),
            toISO: toDate.toISOString(),
        };
    }

    if (range.preset === "today") {
        return {
            fromISO: startOfDay(now).toISOString(),
            toISO: endOfDay(now).toISOString(),
        };
    }

    if (range.preset === "yesterday") {
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        return {
            fromISO: startOfDay(yesterday).toISOString(),
            toISO: endOfDay(yesterday).toISOString(),
        };
    }

    if (range.preset === "this_week") {
        const start = new Date(now);
        const day = start.getDay();
        const diffToMonday = day === 0 ? 6 : day - 1;
        start.setDate(start.getDate() - diffToMonday);

        return {
            fromISO: startOfDay(start).toISOString(),
            toISO: endOfDay(now).toISOString(),
        };
    }

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
        fromISO: startOfDay(startOfMonth).toISOString(),
        toISO: endOfDay(now).toISOString(),
    };
}

function applyDateRange<T extends { gte: Function; lte: Function }>(
    query: T,
    fromISO?: string,
    toISO?: string,
    column = "created_at"
): T {
    let nextQuery = query;
    if (fromISO) {
        nextQuery = nextQuery.gte(column, fromISO);
    }
    if (toISO) {
        nextQuery = nextQuery.lte(column, toISO);
    }
    return nextQuery;
}

/**
 * Fetch dashboard data with parallel queries
 */
export function useDashboardQuery(range: DashboardDateRange) {
    const vendorId = useVendorIdStore((state) => state.vendorId);
    const { fromISO, toISO } = getRangeBounds(range);

    return useQuery({
        queryKey: dashboardKeys.stats(vendorId || "", range),
        queryFn: async (): Promise<DashboardData> => {
            if (!vendorId) {
                throw new Error("Vendor ID not available");
            }

            const supabase = createBrowserClient();

            // Parallel queries for all dashboard metrics
            const totalProductsQuery = applyDateRange(
                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", vendorId)
                    .eq("is_deleted", false),
                fromISO,
                toISO
            );

            const activeProductsQuery = applyDateRange(
                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", vendorId)
                    .eq("is_active", true)
                    .eq("is_deleted", false),
                fromISO,
                toISO
            );

            const totalOrdersQuery = applyDateRange(
                supabase
                    .from("orders")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", vendorId),
                fromISO,
                toISO
            );

            const pendingOrdersQuery = applyDateRange(
                supabase
                    .from("orders")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", vendorId)
                    .eq("status", "pending"),
                fromISO,
                toISO
            );

            const revenueQuery = applyDateRange(
                supabase
                    .from("orders")
                    .select("total_amount, commission_amount, vendor_payable, created_at")
                    .eq("vendor_id", vendorId),
                fromISO,
                toISO
            );

            const recentOrdersQuery = applyDateRange(
                supabase
                    .from("orders")
                    .select("id, order_number, status, total_amount, created_at")
                    .eq("vendor_id", vendorId)
                    .order("created_at", { ascending: false })
                    .limit(5),
                fromISO,
                toISO
            );

            const [totalProductsRes, activeProductsRes, totalOrdersRes, pendingOrdersRes, revenueRes, recentOrdersRes] =
                await Promise.all([
                    totalProductsQuery,
                    activeProductsQuery,
                    totalOrdersQuery,
                    pendingOrdersQuery,
                    revenueQuery,
                    recentOrdersQuery,
                ]);

            // Handle schema drift for commission_amount/vendor_payable columns
            let orderRows = revenueRes.data || [];
            if (revenueRes.error) {
                const errorMessage = `${revenueRes.error.message || ""} ${revenueRes.error.details || ""}`.toLowerCase();
                if (errorMessage.includes("commission_amount") || errorMessage.includes("vendor_payable") || errorMessage.includes("column") || errorMessage.includes("does not exist")) {
                    console.warn("[Dashboard] Schema drift detected in revenue query, retrying with minimal select:", revenueRes.error.message);
                    // Retry with minimal columns
                    const fallbackRevenueQuery = applyDateRange(
                        supabase
                            .from("orders")
                            .select("total_amount, created_at")
                            .eq("vendor_id", vendorId),
                        fromISO,
                        toISO
                    );
                    const fallbackRes = await fallbackRevenueQuery;
                    orderRows = (fallbackRes.data || []) as any;
                }
            }

            const totalRevenue = orderRows.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
            const totalCommission = orderRows.reduce((sum, o) => sum + (Number((o as any).commission_amount) || 0), 0);
            const revenueAfterCommission = orderRows.reduce((sum, o) => sum + (Number((o as any).vendor_payable) || Number(o.total_amount) || 0), 0);

            const dailyMap = new Map<string, number>();
            orderRows.forEach((row) => {
                if (!row.created_at) return;
                const dateKey = new Date(row.created_at).toISOString().slice(0, 10);
                // Use vendor_payable if available, otherwise total_amount
                const amount = Number((row as any).vendor_payable) || Number(row.total_amount) || 0;
                dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + amount);
            });

            const revenueSeries = Array.from(dailyMap.entries())
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([dateKey, value]) => ({
                    dateLabel: new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric" }).format(new Date(dateKey)),
                    value: Math.round(value),
                }));

            return {
                stats: {
                    totalProducts: totalProductsRes.count || 0,
                    activeProducts: activeProductsRes.count || 0,
                    totalOrders: totalOrdersRes.count || 0,
                    pendingOrders: pendingOrdersRes.count || 0,
                    totalRevenue,
                    totalCommission,
                    revenueAfterCommission,
                },
                recentOrders: recentOrdersRes.data || [],
                revenueSeries,
            };
        },
        enabled: !!vendorId,
        staleTime: 2 * 60 * 1000,
        gcTime: 5 * 60 * 1000, // 5 minutes
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchOnMount: false,
    });
}
