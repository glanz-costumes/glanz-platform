/**
 * Vendor Dashboard Home Page
 * Professional layout: welcome, key stats, recent orders, quick actions
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-provider";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { useVendorStore } from "@/stores/use-vendor-store";
import { useDashboardQuery } from "@/lib/hooks/use-dashboard-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Package,
    ShoppingCart,
    TrendingUp,
    DollarSign,
    AlertCircle,
    ArrowRight,
    Plus,
} from "lucide-react";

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
        <Card className={isHighlight ? "border-primary shadow-md" : ""}>
            <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium uppercase tracking-wider mb-1 text-muted-foreground">
                            {title}
                        </p>
                        <p className={`font-semibold tabular-nums tracking-tight ${isHighlight ? "text-2xl" : "text-xl"}`}>
                            {value}
                        </p>
                        {subtitle && (
                            <p className="text-xs mt-0.5 text-muted-foreground">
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
            </CardContent>
        </Card>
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
                    <Card key={i} className="h-24">
                        <CardContent className="p-5">
                            <Skeleton className="h-full w-full" />
                        </CardContent>
                    </Card>
                ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                    <Card key={i} className="h-24">
                        <CardContent className="p-5">
                            <Skeleton className="h-full w-full" />
                        </CardContent>
                    </Card>
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="h-80">
                    <CardContent className="p-6">
                        <Skeleton className="h-full w-full" />
                    </CardContent>
                </Card>
                <Card className="h-80">
                    <CardContent className="p-6">
                        <Skeleton className="h-full w-full" />
                    </CardContent>
                </Card>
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

    // Use TanStack Query for dashboard data
    const { data: dashboardData, isLoading: loading } = useDashboardQuery();
    
    const stats = dashboardData?.stats || {
        totalProducts: 0,
        activeProducts: 0,
        totalOrders: 0,
        pendingOrders: 0,
        totalRevenue: 0,
        totalCommission: 0,
        revenueAfterCommission: 0,
    };
    const recentOrders = dashboardData?.recentOrders || [];
    
    // Ensure vendor ID is loaded
    React.useEffect(() => {
        if (!vendorId) {
            fetchVendorId();
        }
    }, [vendorId, fetchVendorId]);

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
            <Card className="overflow-hidden border" style={{ borderColor: "var(--admin-border)" }}>
                <CardContent className="p-5 md:p-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="space-y-1">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {getGreeting()}, {displayName}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Here's what's happening with your store today.
                            </p>
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: "var(--admin-secondary-light)", color: "var(--admin-secondary)" }}>
                                    {stats.activeProducts} active products
                                </span>
                                <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" }}>
                                    {stats.pendingOrders} pending orders
                                </span>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button asChild variant="outline" className="h-9">
                                <Link href="/dashboard/products/new" prefetch>
                                    <Package className="w-4 h-4 mr-1.5" />
                                    Add product
                                </Link>
                            </Button>
                            <Button
                                asChild
                                className="h-9"
                                style={{ background: "var(--admin-secondary)", color: "#fff" }}
                            >
                                <Link href="/dashboard/orders/create" prefetch>
                                    <Plus className="w-4 h-4 mr-1.5" />
                                    Create order
                                </Link>
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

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
                <h2 id="stats-revenue" className="text-sm font-medium mb-3 text-muted-foreground">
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
                <Card className="lg:col-span-3 overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Recent orders</CardTitle>
                        <Button variant="link" size="sm" asChild>
                            <Link href="/dashboard/orders" prefetch>
                                View all
                                <ArrowRight className="w-4 h-4 ml-1" />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent className="min-h-[200px] p-0">
                        {recentOrders.length > 0 ? (
                            <ul className="divide-y">
                                {recentOrders.map((order) => (
                                    <li key={order.id}>
                                        <Link
                                            href={`/dashboard/orders/${order.id}`}
                                            className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-muted/50 focus:bg-muted/50 focus:outline-none"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-medium truncate">
                                                    #{order.order_number}
                                                </p>
                                                <p className="text-sm mt-0.5 text-muted-foreground">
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
                                                <span className="font-medium tabular-nums">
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
                                    <ShoppingCart className="w-6 h-6" style={{ color: "var(--admin-text-muted)" }} />
                                </div>
                                <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                    No orders yet
                                </p>
                                <p className="text-sm mb-4 max-w-xs" style={{ color: "var(--admin-text-muted)" }}>
                                    Create an order or wait for customers to place orders.
                                </p>
                                <Button
                                    asChild
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm"
                                    style={{ background: "var(--admin-secondary)", color: "#fff" }}
                                >
                                    <Link href="/dashboard/orders/create">
                                        Create order
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Quick actions */}
                <div className="lg:col-span-2">
                    <Card className="h-full lg:sticky lg:top-6">
                        <CardHeader>
                            <CardTitle>Quick actions</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <nav className="space-y-2" aria-label="Quick actions">
                                <Button
                                    asChild
                                    className="w-full justify-start h-auto p-4"
                                    size="lg"
                                    style={{ background: "var(--admin-secondary)", color: "#fff" }}
                                >
                                    <Link href="/dashboard/orders/create" prefetch>
                                        <span className="p-2 rounded-lg bg-white/20 mr-3">
                                            <Plus className="w-5 h-5" />
                                        </span>
                                        <span className="text-left">
                                            <span className="block font-medium">Create order</span>
                                            <span className="block text-xs opacity-90">Fast checkout entry</span>
                                        </span>
                                    </Link>
                                </Button>

                                <Button
                                    asChild
                                    variant="outline"
                                    className="w-full justify-start h-auto p-4 border"
                                    size="lg"
                                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                >
                                    <Link href="/dashboard/products/new" prefetch>
                                        <span
                                            className="p-2 rounded-lg mr-3"
                                            style={{ background: "var(--admin-secondary-light)" }}
                                        >
                                            <Package className="w-5 h-5" style={{ color: "var(--admin-secondary)" }} />
                                        </span>
                                        <span className="text-left">
                                            <span className="block font-medium">Add product</span>
                                            <span className="block text-xs text-muted-foreground">List a new item quickly</span>
                                        </span>
                                    </Link>
                                </Button>

                                <Button asChild variant="outline" className="w-full justify-start h-auto p-4" size="lg">
                                    <Link href="/dashboard/orders" prefetch>
                                        <span className="p-2 rounded-lg bg-muted mr-3">
                                            <ShoppingCart className="w-5 h-5 text-muted-foreground" />
                                        </span>
                                        <span className="text-left">
                                            <span className="block font-medium">Manage orders</span>
                                            <span className="block text-xs text-muted-foreground">Track status and fulfillment</span>
                                        </span>
                                    </Link>
                                </Button>

                                <Button asChild variant="outline" className="w-full justify-start h-auto p-4" size="lg">
                                    <Link href="/dashboard/store" prefetch>
                                        <span className="p-2 rounded-lg bg-muted mr-3">
                                            <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            </svg>
                                        </span>
                                        <span className="font-medium">Store settings</span>
                                    </Link>
                                </Button>

                                <Button asChild variant="outline" className="w-full justify-start h-auto p-4" size="lg">
                                    <Link href="/dashboard/analytics" prefetch>
                                        <span className="p-2 rounded-lg bg-muted mr-3">
                                            <TrendingUp className="w-5 h-5 text-muted-foreground" />
                                        </span>
                                        <span className="font-medium">Analytics</span>
                                    </Link>
                                </Button>
                            </nav>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
