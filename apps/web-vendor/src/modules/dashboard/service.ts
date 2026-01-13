/**
 * Dashboard Module - Business Logic Service
 * Handles dashboard data aggregation and business logic
 */

import { createBrowserClient } from "@glanz/supabase-client";
import { getVendorId, createAdminClient } from "@/lib/api/auth";
import type { DashboardStats } from "./types";

/**
 * Dashboard Service
 */
export class DashboardService {
    /**
     * Get vendor ID from current user
     */
    private static async getVendorIdFromUser(): Promise<string | null> {
        try {
            const supabase = createBrowserClient();
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return null;

            const adminSupabase = createAdminClient();
            return await getVendorId(adminSupabase, user.id);
        } catch {
            return null;
        }
    }

    /**
     * Fetch dashboard statistics
     */
    static async fetchDashboardStats(): Promise<DashboardStats> {
        const vendorId = await this.getVendorIdFromUser();
        if (!vendorId) {
            throw new Error("Vendor not found");
        }

        const supabase = createBrowserClient();

        // Fetch all stats in parallel
        const [
            productsResult,
            activeProductsResult,
            ordersResult,
            pendingOrdersResult,
            revenueResult,
            monthlyRevenueResult,
            lowStockResult,
        ] = await Promise.all([
            // Total products
            supabase
                .from("products")
                .select("id", { count: "exact", head: true })
                .eq("vendor_id", vendorId)
                .eq("is_deleted", false),
            // Active products
            supabase
                .from("products")
                .select("id", { count: "exact", head: true })
                .eq("vendor_id", vendorId)
                .eq("is_active", true)
                .eq("is_deleted", false),
            // Total orders
            supabase
                .from("orders")
                .select("id", { count: "exact", head: true })
                .eq("vendor_id", vendorId),
            // Pending orders
            supabase
                .from("orders")
                .select("id", { count: "exact", head: true })
                .eq("vendor_id", vendorId)
                .in("status", ["pending", "confirmed", "processing"]),
            // Total revenue
            supabase
                .from("orders")
                .select("total_amount")
                .eq("vendor_id", vendorId)
                .eq("status", "delivered"),
            // Monthly revenue
            supabase
                .from("orders")
                .select("total_amount")
                .eq("vendor_id", vendorId)
                .eq("status", "delivered")
                .gte("created_at", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
            // Low stock products (products where total_stock <= low_stock_threshold)
            supabase
                .from("products")
                .select("id, total_stock, low_stock_threshold", { count: "exact" })
                .eq("vendor_id", vendorId)
                .eq("is_deleted", false),
        ]);

        const totalRevenue =
            revenueResult.data?.reduce((sum, order) => sum + (order.total_amount || 0), 0) || 0;
        const monthlyRevenue =
            monthlyRevenueResult.data?.reduce((sum, order) => sum + (order.total_amount || 0), 0) || 0;

        // Calculate low stock products (where total_stock <= low_stock_threshold)
        const lowStockProducts =
            lowStockResult.data?.filter(
                (product) => product.total_stock <= (product.low_stock_threshold || 0)
            ).length || 0;

        return {
            totalProducts: productsResult.count || 0,
            activeProducts: activeProductsResult.count || 0,
            totalOrders: ordersResult.count || 0,
            pendingOrders: pendingOrdersResult.count || 0,
            totalRevenue,
            monthlyRevenue,
            lowStockProducts,
        };
    }
}
