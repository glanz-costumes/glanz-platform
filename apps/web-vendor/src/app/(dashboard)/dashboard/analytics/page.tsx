/**
 * Analytics Dashboard Page
 * View sales metrics, revenue trends, and product performance
 */

"use client";

import * as React from "react";
import { useAnalyticsStore } from "@/stores/use-analytics-store";
import { RevenueChart } from "@/components/analytics/revenue-chart";
import { StatusChart } from "@/components/analytics/status-chart";
import { ProductPerformanceList } from "@/components/analytics/product-performance-list";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { AnalyticsPeriod } from "@/stores/use-analytics-store";

// Format currency
function formatCurrency(value: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
}

// Period options
const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "year", label: "This Year" },
    { value: "all", label: "All Time" },
];

// Stats Card Component
function StatsCard({
    title,
    value,
    growth,
    icon,
    tone = "primary",
}: {
    title: string;
    value: string;
    growth?: number;
    icon: React.ReactNode;
    tone?: "primary" | "success" | "warning" | "info";
}) {
    const isPositiveGrowth = growth !== undefined && growth >= 0;
    const toneStyles = {
        primary: { bg: "var(--admin-secondary-light)", text: "var(--admin-secondary)" },
        success: { bg: "var(--admin-success-light)", text: "var(--admin-success-dark)" },
        warning: { bg: "var(--admin-warning-light)", text: "var(--admin-warning-dark)" },
        info: { bg: "rgba(59, 130, 246, 0.10)", text: "var(--admin-info)" },
    };
    const style = toneStyles[tone];

    return (
        <div className="rounded-xl border p-4 sm:p-5" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs sm:text-sm" style={{ color: "var(--admin-text-muted)" }}>{title}</p>
                    <p className="text-lg sm:text-2xl font-bold mt-1" style={{ color: "var(--admin-text)" }}>{value}</p>
                    {growth !== undefined && (
                        <div className="flex items-center gap-1 mt-1">
                            <span
                                className={`inline-flex items-center text-xs font-medium ${
                                    isPositiveGrowth ? "text-green-600" : "text-red-600"
                                }`}
                            >
                                {isPositiveGrowth ? (
                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                            fillRule="evenodd"
                                            d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                ) : (
                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                            fillRule="evenodd"
                                            d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                )}
                                {Math.abs(growth).toFixed(1)}%
                            </span>
                            <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>vs last period</span>
                        </div>
                    )}
                </div>
                <div
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center"
                    style={{ background: style.bg, color: style.text }}
                >
                    <span>{icon}</span>
                </div>
            </div>
        </div>
    );
}

// Card component
function Card({
    title,
    children,
    className = "",
    action,
}: {
    title: string;
    children: React.ReactNode;
    className?: string;
    action?: React.ReactNode;
}) {
    return (
        <div className={`rounded-xl border overflow-hidden ${className}`} style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
            <div className="px-4 sm:px-5 py-3 border-b flex items-center justify-between" style={{ borderColor: "var(--admin-border)" }}>
                <h3 className="font-semibold" style={{ color: "var(--admin-text)" }}>{title}</h3>
                {action}
            </div>
            <div className="p-4 sm:p-5">{children}</div>
        </div>
    );
}

// Loading skeleton
function AnalyticsSkeleton() {
    return (
        <div className="animate-pulse space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-28 rounded-xl" style={{ background: "var(--admin-border-light)" }} />
                ))}
            </div>
            <div className="h-80 rounded-xl" style={{ background: "var(--admin-border-light)" }} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-80 rounded-xl" style={{ background: "var(--admin-border-light)" }} />
                <div className="h-80 rounded-xl" style={{ background: "var(--admin-border-light)" }} />
            </div>
        </div>
    );
}

export default function AnalyticsPage() {
    const { analytics, loading, period, fetchAnalytics, setPeriod } = useAnalyticsStore();

    // Fetch analytics on mount
    React.useEffect(() => {
        fetchAnalytics();
    }, [fetchAnalytics]);

    // Handle period change
    const handlePeriodChange = (value: AnalyticsPeriod) => {
        setPeriod(value);
    };

    if (loading && !analytics) {
        return (
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: "var(--admin-text)" }}>Analytics</h1>
                        <p className="mt-1" style={{ color: "var(--admin-text-muted)" }}>Track your sales and performance</p>
                    </div>
                </div>
                <AnalyticsSkeleton />
            </div>
        );
    }

    const summary = analytics?.salesSummary;

    return (
        <div className="space-y-6">
            {/* Header */}
            <Card title="Analytics Overview">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: "var(--admin-text)" }}>Analytics</h1>
                        <p className="mt-1" style={{ color: "var(--admin-text-muted)" }}>Track your sales and performance</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Select value={period} onValueChange={(value) => handlePeriodChange(value as AnalyticsPeriod)}>
                            <SelectTrigger className="w-[170px]">
                                <SelectValue placeholder="Select period" />
                            </SelectTrigger>
                            <SelectContent>
                                {PERIOD_OPTIONS.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" onClick={() => fetchAnalytics()} disabled={loading}>
                            <svg
                                className={`w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                />
                            </svg>
                            Refresh
                        </Button>
                    </div>
                </div>
            </Card>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <StatsCard
                    title="Total Revenue"
                    value={formatCurrency(summary?.totalRevenue || 0)}
                    tone="primary"
                    icon={
                        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                    title="Period Revenue"
                    value={formatCurrency(summary?.revenueThisPeriod || 0)}
                    growth={summary?.revenueGrowth}
                    tone="success"
                    icon={
                        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                            />
                        </svg>
                    }
                />
                <StatsCard
                    title="Total Orders"
                    value={summary?.totalOrders?.toString() || "0"}
                    tone="warning"
                    icon={
                        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                    title="Avg Order Value"
                    value={formatCurrency(summary?.averageOrderValue || 0)}
                    tone="info"
                    icon={
                        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                        </svg>
                    }
                />
            </div>

            {/* Revenue Chart */}
            <Card title="Revenue Trends">
                <RevenueChart data={analytics?.revenueTrends || []} />
            </Card>

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Status Breakdown */}
                <Card title="Order Status Breakdown">
                    <StatusChart data={analytics?.statusBreakdown || []} />
                </Card>

                {/* Top Products */}
                <Card title="Top Performing Products">
                    <ProductPerformanceList products={analytics?.productPerformance || []} />
                </Card>
            </div>
        </div>
    );
}
