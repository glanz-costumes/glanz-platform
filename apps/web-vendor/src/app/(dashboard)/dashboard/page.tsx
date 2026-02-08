/**
 * Vendor Dashboard Home Page
 * Professional layout: welcome, key stats, recent orders, quick actions
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";
import { useAuth } from "@/lib/auth-provider";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { useVendorStore } from "@/stores/use-vendor-store";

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

const cardBase = {
    background: "var(--admin-bg-card)",
    border: "1px solid var(--admin-border)",
    borderRadius: "var(--admin-radius-xl)",
    boxShadow: "var(--admin-shadow-sm)",
};

// Stats card: compact and scannable
const StatsCard = React.memo(function StatsCard({
    title,
    value,
    subtitle,
    icon,
    color = "primary",
    size = "default",
}: {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    color?: "primary" | "success" | "warning" | "info";
    size?: "default" | "highlight";
}) {
    const colors = {
        primary: { bg: "rgba(45, 51, 148, 0.08)", icon: "var(--admin-secondary)" },
        success: { bg: "rgba(34, 197, 94, 0.08)", icon: "var(--admin-success)" },
        warning: { bg: "rgba(234, 179, 8, 0.08)", icon: "var(--admin-warning)" },
        info: { bg: "rgba(59, 130, 246, 0.08)", icon: "var(--admin-info)" },
    };
    const c = colors[color];
    const isHighlight = size === "highlight";

    return (
        <div
            className="rounded-xl p-5 border transition-all duration-200 hover:shadow-md focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-[var(--admin-secondary)]"
            style={{
                ...cardBase,
                ...(isHighlight ? { borderColor: "var(--admin-secondary)", boxShadow: "var(--admin-shadow)" } : {}),
            }}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: "var(--admin-text-muted)" }}>
                        {title}
                    </p>
                    <p
                        className="font-semibold tabular-nums tracking-tight"
                        style={{
                            color: "var(--admin-text)",
                            fontSize: isHighlight ? "var(--admin-font-size-2xl)" : "var(--admin-font-size-xl)",
                        }}
                    >
                        {value}
                    </p>
                    {subtitle && (
                        <p className="text-xs mt-0.5" style={{ color: "var(--admin-text-subdued)" }}>
                            {subtitle}
                        </p>
                    )}
                </div>
                <div
                    className="flex-shrink-0 p-2.5 rounded-xl"
                    style={{ background: c.bg, color: c.icon }}
                    aria-hidden
                >
                    {icon}
                </div>
            </div>
        </div>
    );
});

// Skeleton for initial load
function DashboardSkeleton() {
    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col gap-1">
                <div className="h-8 w-48 rounded-md bg-[var(--admin-border)]" />
                <div className="h-4 w-64 rounded-md bg-[var(--admin-border-light)]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 rounded-xl bg-[var(--admin-border-light)]" />
                ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 rounded-xl bg-[var(--admin-border-light)]" />
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border p-6 h-80" style={{ ...cardBase }} />
                <div className="rounded-xl border p-6 h-80" style={{ ...cardBase }} />
            </div>
        </div>
    );
}

function getGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
}

export default function DashboardPage() {
    const { user } = useAuth();
    const fetchVendorId = useVendorIdStore((state) => state.fetchVendorId);
    const vendorId = useVendorIdStore((state) => state.vendorId);
    const { vendor, fetchVendorProfile } = useVendorStore();

    // Load vendor profile so display name uses owner_name (Store settings); stays in sync after they update it
    React.useEffect(() => {
        if (user?.id) fetchVendorProfile();
    }, [user?.id, fetchVendorProfile]);

    const [stats, setStats] = React.useState<DashboardStats>({
        totalProducts: 0,
        activeProducts: 0,
        totalOrders: 0,
        pendingOrders: 0,
        totalRevenue: 0,
        totalCommission: 0,
        revenueAfterCommission: 0,
    });
    const [recentOrders, setRecentOrders] = React.useState<RecentOrder[]>([]);
    const [loading, setLoading] = React.useState(true);

    const fetchDashboardData = React.useCallback(async () => {
        try {
            const supabase = createBrowserClient();
            const currentVendorId = vendorId || (await fetchVendorId());

            if (!currentVendorId) {
                setLoading(false);
                return;
            }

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
                    .eq("vendor_id", currentVendorId)
                    .eq("is_deleted", false),
                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", currentVendorId)
                    .eq("is_active", true)
                    .eq("is_deleted", false),
                supabase
                    .from("orders")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", currentVendorId),
                supabase
                    .from("orders")
                    .select("*", { count: "exact", head: true })
                    .eq("vendor_id", currentVendorId)
                    .eq("status", "pending"),
                supabase
                    .from("orders")
                    .select("total_amount, commission_amount, vendor_payable")
                    .eq("vendor_id", currentVendorId),
                supabase
                    .from("orders")
                    .select("id, order_number, status, total_amount, created_at")
                    .eq("vendor_id", currentVendorId)
                    .order("created_at", { ascending: false })
                    .limit(5),
            ]);

            const orderRows = revenueRes.data || [];
            const totalRevenue = orderRows.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
            const totalCommission = orderRows.reduce((sum, o) => sum + (Number(o.commission_amount) || 0), 0);
            const revenueAfterCommission = orderRows.reduce((sum, o) => sum + (Number(o.vendor_payable) || 0), 0);

            setStats({
                totalProducts: totalProductsRes.count || 0,
                activeProducts: activeProductsRes.count || 0,
                totalOrders: totalOrdersRes.count || 0,
                pendingOrders: pendingOrdersRes.count || 0,
                totalRevenue,
                totalCommission,
                revenueAfterCommission,
            });
            setRecentOrders(recentOrdersRes.data || []);
        } catch (error) {
            console.error("Dashboard fetch error:", error);
        } finally {
            setLoading(false);
        }
    }, [vendorId, fetchVendorId]);

    React.useEffect(() => {
        const loadData = async () => {
            await fetchVendorId();
        };
        loadData();
    }, [fetchVendorId]);

    React.useEffect(() => {
        if (vendorId) {
            fetchDashboardData();
        }
    }, [vendorId, fetchDashboardData]);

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

    const statusStyle = React.useCallback((status: string) => {
        const s = status.toLowerCase();
        if (s === "completed" || s === "delivered") {
            return { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" };
        }
        if (s === "cancelled" || s === "refunded") {
            return { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" };
        }
        return { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" };
    }, []);

    if (loading) {
        return <DashboardSkeleton />;
    }

    // Prefer vendor.owner_name (Store settings) so updates show immediately; fallback to auth user
    const displayName = vendor?.owner_name?.trim() || user?.fullName || user?.email?.split("@")[0] || "Vendor";

    return (
        <div className="space-y-8">
            {/* Page header: greeting + short description */}
            <header className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--admin-text)" }}>
                    {getGreeting()}, {displayName}
                </h1>
                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Here’s what’s happening with your store today.
                </p>
            </header>

            {/* Primary stats: at a glance */}
            <section aria-labelledby="stats-overview">
                <h2 id="stats-overview" className="sr-only">
                    Overview
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <StatsCard
                        title="Products"
                        value={stats.totalProducts}
                        subtitle={`${stats.activeProducts} active`}
                        color="primary"
                        icon={
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                        }
                    />
                    <StatsCard
                        title="Total orders"
                        value={stats.totalOrders}
                        subtitle={`${stats.pendingOrders} pending`}
                        color="info"
                        icon={
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                        }
                    />
                    <StatsCard
                        title="Pending orders"
                        value={stats.pendingOrders}
                        subtitle="Need attention"
                        color="warning"
                        icon={
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        }
                    />
                </div>
            </section>

            {/* Revenue row: emphasis on "your earnings" */}
            <section aria-labelledby="stats-revenue">
                <h2 id="stats-revenue" className="text-sm font-medium mb-3" style={{ color: "var(--admin-text-muted)" }}>
                    Revenue
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatsCard
                        title="Gross revenue"
                        value={formatCurrency(stats.totalRevenue)}
                        subtitle="Total sales"
                        color="info"
                        icon={
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        }
                    />
                    <StatsCard
                        title="Commission"
                        value={formatCurrency(stats.totalCommission)}
                        subtitle="Platform fee"
                        color="warning"
                        icon={
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
                            </svg>
                        }
                    />
                    <StatsCard
                        title="Your earnings"
                        value={formatCurrency(stats.revenueAfterCommission)}
                        subtitle="After commission"
                        color="success"
                        size="highlight"
                        icon={
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        }
                    />
                </div>
            </section>

            {/* Main content: recent orders + quick actions */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                {/* Recent orders - takes more space */}
                <div
                    className="lg:col-span-3 rounded-xl border overflow-hidden"
                    style={cardBase}
                >
                    <div className="p-5 flex items-center justify-between border-b" style={{ borderColor: "var(--admin-border)" }}>
                        <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                            Recent orders
                        </h2>
                        <Link
                            href="/dashboard/orders"
                            prefetch
                            className="text-sm font-medium py-1.5 px-2 rounded-md transition-colors hover:bg-[var(--admin-bg-hover)]"
                            style={{ color: "var(--admin-secondary)" }}
                        >
                            View all →
                        </Link>
                    </div>
                    <div className="min-h-[200px]">
                        {recentOrders.length > 0 ? (
                            <ul className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                                {recentOrders.map((order) => (
                                    <li key={order.id}>
                                        <Link
                                            href={`/dashboard/orders/${order.id}`}
                                            className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[var(--admin-bg-hover)] focus:bg-[var(--admin-bg-hover)] focus:outline-none focus:ring-0"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-medium truncate" style={{ color: "var(--admin-text)" }}>
                                                    #{order.order_number}
                                                </p>
                                                <p className="text-sm mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
                                                    {formatDate(order.created_at)}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3 flex-shrink-0">
                                                <span
                                                    className="px-2.5 py-1 rounded-full text-xs font-medium capitalize"
                                                    style={statusStyle(order.status)}
                                                >
                                                    {order.status}
                                                </span>
                                                <span className="font-medium tabular-nums" style={{ color: "var(--admin-text)" }}>
                                                    {formatCurrency(order.total_amount)}
                                                </span>
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                                <div
                                    className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
                                    style={{ background: "var(--admin-border-light)" }}
                                >
                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text-muted)">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                </div>
                                <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                    No orders yet
                                </p>
                                <p className="text-sm mb-4 max-w-xs" style={{ color: "var(--admin-text-muted)" }}>
                                    Create an order or wait for customers to place orders.
                                </p>
                                <Link
                                    href="/dashboard/orders/create"
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm text-white transition-colors hover:opacity-90"
                                    style={{ background: "var(--admin-secondary)" }}
                                >
                                    Create order
                                </Link>
                            </div>
                        )}
                    </div>
                </div>

                {/* Quick actions */}
                <div className="lg:col-span-2">
                    <div className="rounded-xl border p-5 h-full" style={cardBase}>
                        <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                            Quick actions
                        </h2>
                        <nav className="space-y-2" aria-label="Quick actions">
                            <Link
                                href="/dashboard/orders/create"
                                prefetch
                                className="flex items-center gap-3 p-4 rounded-xl transition-all hover:shadow-md active:scale-[0.99] text-white font-medium"
                                style={{
                                    background: "var(--admin-secondary)",
                                    boxShadow: "0 2px 8px rgba(45, 51, 148, 0.25)",
                                }}
                            >
                                <span className="p-2 rounded-lg bg-white/20">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                                    </svg>
                                </span>
                                <span className="text-left">
                                    Create order
                                </span>
                            </Link>

                            <Link
                                href="/dashboard/products/new"
                                prefetch
                                className="flex items-center gap-3 p-4 rounded-xl border transition-all hover:bg-[var(--admin-bg-hover)] active:scale-[0.99]"
                                style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                            >
                                <span className="p-2 rounded-lg" style={{ background: "var(--admin-secondary-light)" }}>
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="var(--admin-secondary)">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                </span>
                                <span className="font-medium">Add product</span>
                            </Link>

                            <Link
                                href="/dashboard/orders"
                                prefetch
                                className="flex items-center gap-3 p-4 rounded-xl border transition-all hover:bg-[var(--admin-bg-hover)] active:scale-[0.99]"
                                style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                            >
                                <span className="p-2 rounded-lg" style={{ background: "var(--admin-border-light)" }}>
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text-muted)">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                </span>
                                <span className="font-medium">Manage orders</span>
                            </Link>

                            <Link
                                href="/dashboard/store"
                                prefetch
                                className="flex items-center gap-3 p-4 rounded-xl border transition-all hover:bg-[var(--admin-bg-hover)] active:scale-[0.99]"
                                style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                            >
                                <span className="p-2 rounded-lg" style={{ background: "var(--admin-border-light)" }}>
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text-muted)">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                </span>
                                <span className="font-medium">Store settings</span>
                            </Link>

                            <Link
                                href="/dashboard/analytics"
                                prefetch
                                className="flex items-center gap-3 p-4 rounded-xl border transition-all hover:bg-[var(--admin-bg-hover)] active:scale-[0.99]"
                                style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                            >
                                <span className="p-2 rounded-lg" style={{ background: "var(--admin-border-light)" }}>
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text-muted)">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                    </svg>
                                </span>
                                <span className="font-medium">Analytics</span>
                            </Link>
                        </nav>
                    </div>
                </div>
            </div>
        </div>
    );
}
