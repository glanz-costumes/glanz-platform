/**
 * Vendor Dashboard Home Page
 * Shows key stats and recent activity for the vendor
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";
import { useAuth } from "@/lib/auth-provider";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";

interface DashboardStats {
    totalProducts: number;
    activeProducts: number;
    totalOrders: number;
    pendingOrders: number;
    totalRevenue: number;
}

interface RecentOrder {
    id: string;
    order_number: string;
    status: string;
    total_amount: number;
    created_at: string;
}

// Stats Card Component with Icon - Memoized for performance
const StatsCard = React.memo(function StatsCard({
    title,
    value,
    subtitle,
    icon,
    color = "primary",
}: {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    color?: "primary" | "success" | "warning" | "info";
}) {
    const colors = {
        primary: { bg: "rgba(45, 51, 148, 0.1)", icon: "var(--admin-secondary)" },
        success: { bg: "rgba(34, 197, 94, 0.1)", icon: "var(--admin-success)" },
        warning: { bg: "rgba(234, 179, 8, 0.1)", icon: "var(--admin-warning)" },
        info: { bg: "rgba(59, 130, 246, 0.1)", icon: "var(--admin-info)" },
    };

    return (
        <div className="rounded-lg p-6 border transition-all hover:shadow-md" style={{ 
            background: "var(--admin-bg-card)", 
            boxShadow: "var(--admin-shadow-sm)",
            borderColor: "var(--admin-border)"
        }}>
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                        {title}
                    </p>
                    <p className="text-3xl font-semibold mb-1" style={{ color: "var(--admin-text)" }}>
                        {value}
                    </p>
                    {subtitle && (
                        <p className="text-xs" style={{ color: "var(--admin-text-subdued)" }}>
                            {subtitle}
                        </p>
                    )}
                </div>
                <div className="p-3 rounded-lg ml-4" style={{ background: colors[color].bg }}>
                    <div style={{ color: colors[color].icon }}>{icon}</div>
                </div>
            </div>
        </div>
    );
});

export default function DashboardPage() {
    const { user } = useAuth();
    const fetchVendorId = useVendorIdStore((state) => state.fetchVendorId);
    const vendorId = useVendorIdStore((state) => state.vendorId);
    
    const [stats, setStats] = React.useState<DashboardStats>({
        totalProducts: 0,
        activeProducts: 0,
        totalOrders: 0,
        pendingOrders: 0,
        totalRevenue: 0,
    });
    const [recentOrders, setRecentOrders] = React.useState<RecentOrder[]>([]);
    const [loading, setLoading] = React.useState(true);

    // Optimized fetch function with memoization
    const fetchDashboardData = React.useCallback(async () => {
        try {
            const supabase = createBrowserClient();

            // Use cached vendor ID or fetch if not available
            const currentVendorId = vendorId || (await fetchVendorId());
            
            if (!currentVendorId) {
                setLoading(false);
                return;
            }

            // Optimized parallel queries - using count-only queries and aggregations
            const [
                totalProductsRes,
                activeProductsRes,
                totalOrdersRes,
                pendingOrdersRes,
                revenueRes,
                recentOrdersRes,
            ] = await Promise.all([
                // Total products count (head: true = count only, no data)
                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", currentVendorId)
                    .eq("is_deleted", false),
                
                // Active products count
                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", currentVendorId)
                    .eq("is_active", true)
                    .eq("is_deleted", false),
                
                // Total orders count
                supabase
                    .from("orders")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", currentVendorId),
                
                // Pending orders count
                supabase
                    .from("orders")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", currentVendorId)
                    .eq("status", "pending"),
                
                // Revenue aggregation - only fetch total_amount column
                supabase
                    .from("orders")
                    .select("total_amount")
                    .eq("vendor_id", currentVendorId),
                
                // Recent orders (limited to 5)
                supabase
                    .from("orders")
                    .select("id, order_number, status, total_amount, created_at")
                    .eq("vendor_id", currentVendorId)
                    .order("created_at", { ascending: false })
                    .limit(5),
            ]);

            // Calculate total revenue from fetched amounts
            const totalRevenue = revenueRes.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;

            setStats({
                totalProducts: totalProductsRes.count || 0,
                activeProducts: activeProductsRes.count || 0,
                totalOrders: totalOrdersRes.count || 0,
                pendingOrders: pendingOrdersRes.count || 0,
                totalRevenue,
            });

            setRecentOrders(recentOrdersRes.data || []);
        } catch (error) {
            console.error("Dashboard fetch error:", error);
        } finally {
            setLoading(false);
        }
    }, [vendorId, fetchVendorId]);

    // Fetch vendor ID on mount, then fetch dashboard data
    React.useEffect(() => {
        const loadData = async () => {
            await fetchVendorId();
        };
        loadData();
    }, [fetchVendorId]);

    // Fetch dashboard data when vendor ID is available
    React.useEffect(() => {
        if (vendorId) {
            fetchDashboardData();
        }
    }, [vendorId, fetchDashboardData]);

    // Memoize formatters to avoid recreation on every render
    const formatDate = React.useCallback((date: string) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }, []);

    const formatCurrency = React.useCallback((amount: number) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(amount);
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div
                    className="w-8 h-8 border-4 rounded-full animate-spin"
                    style={{
                        borderTopColor: "var(--admin-secondary)",
                        borderRightColor: "var(--admin-border)",
                        borderBottomColor: "var(--admin-border)",
                        borderLeftColor: "var(--admin-border)",
                    }}
                />
            </div>
        );
    }

    return (
        <div>
            {/* Page Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-semibold mb-1" style={{ color: "var(--admin-text)" }}>
                    Dashboard
                </h1>
                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Welcome back, {user?.fullName || "Vendor"}</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatsCard
                    title="Total Products"
                    value={stats.totalProducts}
                    subtitle={`${stats.activeProducts} active`}
                    color="primary"
                    icon={
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                            />
                        </svg>
                    }
                />
                <StatsCard
                    title="Total Orders"
                    value={stats.totalOrders}
                    subtitle={`${stats.pendingOrders} pending`}
                    color="success"
                    icon={
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                            />
                        </svg>
                    }
                />
                <StatsCard
                    title="Total Revenue"
                    value={formatCurrency(stats.totalRevenue)}
                    subtitle="All time"
                    color="info"
                    icon={
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                    }
                />
                <StatsCard
                    title="Pending"
                    value={stats.pendingOrders}
                    subtitle="Orders to process"
                    color="warning"
                    icon={
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                    }
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Orders */}
                <div
                    className="rounded-lg p-6 border"
                    style={{ 
                        background: "var(--admin-bg-card)", 
                        boxShadow: "var(--admin-shadow-sm)",
                        borderColor: "var(--admin-border)"
                    }}
                >
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                            Recent Orders
                        </h2>
                        <Link
                            href="/dashboard/orders"
                            prefetch={true}
                            className="text-sm font-medium hover:underline transition-all"
                            style={{ color: "var(--admin-secondary)" }}
                        >
                            View All →
                        </Link>
                    </div>

                    {recentOrders.length > 0 ? (
                        <div className="space-y-3">
                            {recentOrders.map((order) => (
                                <div
                                    key={order.id}
                                    className="flex items-center justify-between py-3"
                                    style={{ borderBottom: "1px solid var(--admin-border)" }}
                                >
                                    <div>
                                        <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                                            #{order.order_number}
                                        </p>
                                        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                            {formatDate(order.created_at)}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <span
                                            className="px-2 py-1 rounded-full text-xs font-medium"
                                            style={{
                                                background:
                                                    order.status === "completed"
                                                        ? "var(--admin-success-light)"
                                                        : "var(--admin-warning-light)",
                                                color:
                                                    order.status === "completed"
                                                        ? "var(--admin-success-dark)"
                                                        : "var(--admin-warning-dark)",
                                            }}
                                        >
                                            {order.status}
                                        </span>
                                        <p className="text-sm mt-1 font-medium" style={{ color: "var(--admin-text)" }}>
                                            {formatCurrency(order.total_amount)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-center py-8" style={{ color: "var(--admin-text-muted)" }}>
                            No orders yet
                        </p>
                    )}
                </div>

                {/* Quick Actions */}
                <div
                    className="rounded-lg p-6 border"
                    style={{ 
                        background: "var(--admin-bg-card)", 
                        boxShadow: "var(--admin-shadow-sm)",
                        borderColor: "var(--admin-border)"
                    }}
                >
                    <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                        Quick Actions
                    </h2>
                    <div className="space-y-3">
                        <Link
                            href="/dashboard/products/new"
                            prefetch={true}
                            className="flex items-center gap-3 p-4 rounded-lg transition-all hover:shadow-md active:scale-[0.98]"
                            style={{ 
                                background: "var(--admin-secondary)", 
                                color: "#fff",
                                boxShadow: "0 1px 3px rgba(45, 51, 148, 0.3)"
                            }}
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            <div>
                                <p className="font-medium">Add New Product</p>
                                <p className="text-xs opacity-80">List a new product for sale</p>
                            </div>
                        </Link>

                        <Link
                            href="/dashboard/orders"
                            prefetch={true}
                            className="flex items-center gap-3 p-4 rounded-lg transition-all hover:bg-[var(--admin-bg-hover)] active:scale-[0.98] border"
                            style={{ 
                                background: "var(--admin-bg-card)", 
                                borderColor: "var(--admin-border)"
                            }}
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text)">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                                />
                            </svg>
                            <div>
                                <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                                    Manage Orders
                                </p>
                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                    View and process orders
                                </p>
                            </div>
                        </Link>

                        <Link
                            href="/dashboard/store"
                            prefetch={true}
                            className="flex items-center gap-3 p-4 rounded-lg transition-all hover:bg-[var(--admin-bg-hover)] active:scale-[0.98] border"
                            style={{ 
                                background: "var(--admin-bg-card)", 
                                borderColor: "var(--admin-border)"
                            }}
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text)">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                                />
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                            </svg>
                            <div>
                                <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                                    Store Settings
                                </p>
                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                    Manage your store profile
                                </p>
                            </div>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
