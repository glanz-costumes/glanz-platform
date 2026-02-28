/**
 * TanStack Query hooks for Dashboard
 * Provides optimized data fetching with parallel queries
 */

import { useQuery } from "@tanstack/react-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { createBrowserClient } from "@glanz/supabase-client";

export const dashboardKeys = {
    all: ["dashboard"] as const,
    stats: (vendorId: string) => [...dashboardKeys.all, "stats", vendorId] as const,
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
}

/**
 * Fetch dashboard data with parallel queries
 */
export function useDashboardQuery() {
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return useQuery({
        queryKey: dashboardKeys.stats(vendorId || ""),
        queryFn: async (): Promise<DashboardData> => {
            if (!vendorId) {
                throw new Error("Vendor ID not available");
            }

            const supabase = createBrowserClient();

            // Parallel queries for all dashboard metrics
            const [
                totalProductsRes,
                activeProductsRes,
                totalOrdersRes,
                pendingOrdersRes,
                revenueRes,
                recentOrdersRes,
            ] = await Promise.all([
                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", vendorId)
                    .eq("is_deleted", false),
                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", vendorId)
                    .eq("is_active", true)
                    .eq("is_deleted", false),
                supabase
                    .from("orders")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", vendorId),
                supabase
                    .from("orders")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", vendorId)
                    .eq("status", "pending"),
                supabase
                    .from("orders")
                    .select("total_amount, commission_amount, vendor_payable")
                    .eq("vendor_id", vendorId),
                supabase
                    .from("orders")
                    .select("id, order_number, status, total_amount, created_at")
                    .eq("vendor_id", vendorId)
                    .order("created_at", { ascending: false })
                    .limit(5),
            ]);

            const orderRows = revenueRes.data || [];
            const totalRevenue = orderRows.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
            const totalCommission = orderRows.reduce((sum, o) => sum + (Number(o.commission_amount) || 0), 0);
            const revenueAfterCommission = orderRows.reduce((sum, o) => sum + (Number(o.vendor_payable) || 0), 0);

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
