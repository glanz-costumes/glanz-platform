"use client";

import * as React from "react";
import Link from "next/link";
import {
    Box,
    ClipboardList,
    Clock3,
    Wallet,
    ArrowUpRight,
    CircleCheck,
    Plus,
    Package,
} from "lucide-react";

import { useAuth } from "@/lib/auth-provider";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { useVendorStore } from "@/stores/use-vendor-store";
import { type DashboardRangePreset, useDashboardQuery } from "@/lib/hooks/use-dashboard-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";

function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
}

function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatCompactAmount(amount: number): string {
    if (amount >= 10000000) return `${Math.round(amount / 10000000)}cr`;
    if (amount >= 100000) return `${Math.round(amount / 100000)}L`;
    if (amount >= 1000) return `${Math.round(amount / 1000)}k`;
    return `${Math.round(amount)}`;
}

function DashboardSkeleton() {
    return (
        <div className="space-y-6 pb-6 animate-in fade-in duration-300">
            <div className="rounded-2xl border p-6">
                <Skeleton className="h-8 w-72" />
                <Skeleton className="mt-3 h-5 w-[420px] max-w-full" />
                <div className="mt-5 flex gap-3">
                    <Skeleton className="h-10 w-32" />
                    <Skeleton className="h-10 w-36" />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((key) => (
                    <Card key={key}>
                        <CardContent className="p-5">
                            <Skeleton className="h-20 w-full" />
                        </CardContent>
                    </Card>
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
                <Card>
                    <CardContent className="p-5">
                        <Skeleton className="h-72 w-full" />
                    </CardContent>
                </Card>
                <div className="space-y-4">
                    {[1, 2, 3].map((key) => (
                        <Card key={key}>
                            <CardContent className="p-5">
                                <Skeleton className="h-20 w-full" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}

function SummaryCard({
    title,
    value,
    subtitle,
    icon,
    chipBg,
    chipColor,
    href,
}: {
    title: string;
    value: string | number;
    subtitle: string;
    icon: React.ReactNode;
    chipBg: string;
    chipColor: string;
    href?: string;
}) {
    const content = (
        <Card className="border shadow-sm transition-shadow hover:shadow-md" style={{ borderColor: "var(--admin-border)" }}>
            <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="text-[30px] font-semibold leading-none mt-2" style={{ color: "var(--admin-text)" }}>
                            {value}
                        </p>
                        <p className="text-xl font-medium" style={{ color: "var(--admin-text)" }}>
                            {title}
                        </p>
                        <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                            {subtitle}
                        </p>
                    </div>
                    <span
                        className="inline-flex items-center justify-center rounded-xl w-11 h-11"
                        style={{ background: chipBg, color: chipColor }}
                    >
                        {icon}
                    </span>
                </div>
            </CardContent>
        </Card>
    );

    if (href) {
        return (
            <Link href={href} prefetch className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--admin-secondary)]">
                {content}
            </Link>
        );
    }

    return (
        content
    );
}

function RevenueMetricCard({
    title,
    value,
    subtitle,
    icon,
    chipBg,
    chipColor,
    href,
}: {
    title: string;
    value: string;
    subtitle: string;
    icon: React.ReactNode;
    chipBg: string;
    chipColor: string;
    href?: string;
}) {
    const content = (
        <Card
            className="border shadow-sm transition-shadow hover:shadow-md"
            style={{
                borderColor: chipColor,
                background: `color-mix(in oklab, ${chipBg} 45%, var(--admin-bg-card))`,
            }}
        >
            <CardContent className="p-5">
                <div className="flex items-center gap-3">
                    <span
                        className="inline-flex items-center justify-center rounded-xl w-11 h-11"
                        style={{ background: chipBg, color: chipColor }}
                    >
                        {icon}
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                            {title}
                        </p>
                        <p className="text-3xl md:text-4xl font-semibold leading-tight" style={{ color: "var(--admin-text)" }}>
                            {value}
                        </p>
                        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                            {subtitle}
                        </p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    if (href) {
        return (
            <Link href={href} prefetch className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--admin-secondary)]">
                {content}
            </Link>
        );
    }

    return (
        content
    );
}

export default function DashboardPage() {
    const { user } = useAuth();
    const fetchVendorId = useVendorIdStore((state) => state.fetchVendorId);
    const vendorId = useVendorIdStore((state) => state.vendorId);
    const { vendor, fetchVendorProfile } = useVendorStore();

    React.useEffect(() => {
        if (!vendorId) {
            fetchVendorId();
        }
    }, [vendorId, fetchVendorId]);

    React.useEffect(() => {
        if (user?.id) {
            fetchVendorProfile();
        }
    }, [user?.id, fetchVendorProfile]);

    const todayISO = React.useMemo(() => new Date().toISOString().slice(0, 10), []);
    const monthStartISO = React.useMemo(() => {
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        return monthStart.toISOString().slice(0, 10);
    }, []);

    const [selectedRange, setSelectedRange] = React.useState<DashboardRangePreset>("this_month");
    const [customFrom, setCustomFrom] = React.useState(monthStartISO);
    const [customTo, setCustomTo] = React.useState(todayISO);

    const dashboardRange = React.useMemo(
        () => ({
            preset: selectedRange,
            from: selectedRange === "custom" ? customFrom : undefined,
            to: selectedRange === "custom" ? customTo : undefined,
        }),
        [selectedRange, customFrom, customTo]
    );

    const { data: dashboardData, isLoading } = useDashboardQuery(dashboardRange);

    const stats = dashboardData?.stats || {
        totalProducts: 0,
        activeProducts: 0,
        totalOrders: 0,
        pendingOrders: 0,
        totalRevenue: 0,
        totalCommission: 0,
        revenueAfterCommission: 0,
    };

    const displayName =
        vendor?.owner_name?.trim() || user?.fullName || user?.email?.split("@")[0] || "Vendor";

    const chartData = React.useMemo(() => {
        const series = dashboardData?.revenueSeries || [];
        if (series.length > 0) {
            return series;
        }

        return [
            {
                value: 0,
                dateLabel: "No data",
            },
        ];
    }, [dashboardData?.revenueSeries]);

    const chartValues = React.useMemo(() => chartData.map((point) => point.value), [chartData]);

    const chartMax = React.useMemo(() => Math.max(...chartValues, 1), [chartValues]);

    const plottedChartData = React.useMemo(() => {
        return chartData.map((point, index) => {
            const denominator = Math.max(chartData.length - 1, 1);
            const x = (index / denominator) * 100;
            const y = 88 - (point.value / chartMax) * 70;
            return { ...point, x, y };
        });
    }, [chartData, chartMax]);

    const chartPoints = React.useMemo(() => {
        return plottedChartData.map((point) => `${point.x},${point.y}`).join(" ");
    }, [plottedChartData]);

    const areaPoints = `${chartPoints} 100,100 0,100`;

    const yAxisLabels = React.useMemo(() => {
        return [chartMax, chartMax * 0.66, chartMax * 0.33, 0].map((value) => Math.round(value));
    }, [chartMax]);

    const xAxisTickLabels = React.useMemo(() => {
        if (plottedChartData.length === 0) return [];

        const positions = [0, 0.2, 0.4, 0.6, 0.8, 1];
        const uniqueIndexes = Array.from(
            new Set(positions.map((position) => Math.round(position * (plottedChartData.length - 1))))
        );

        return uniqueIndexes.map((index) => plottedChartData[index].dateLabel);
    }, [plottedChartData]);

    const chartRef = React.useRef<HTMLDivElement>(null);
    const [activePointIndex, setActivePointIndex] = React.useState<number | null>(null);

    const setActivePointFromClientX = React.useCallback(
        (clientX: number) => {
            const container = chartRef.current;
            if (!container || plottedChartData.length === 0) return;

            const rect = container.getBoundingClientRect();
            const relativeX = Math.min(Math.max(clientX - rect.left, 0), rect.width);
            const ratio = rect.width > 0 ? relativeX / rect.width : 0;
            const nextIndex = Math.round(ratio * (plottedChartData.length - 1));
            setActivePointIndex(nextIndex);
        },
        [plottedChartData.length]
    );

    const activePoint = activePointIndex !== null ? plottedChartData[activePointIndex] : null;

    const rangeOptionLabels: Record<DashboardRangePreset, string> = {
        today: "Today",
        yesterday: "Yesterday",
        this_week: "This Week",
        this_month: "This Month",
        custom: "Custom",
    };

    if (isLoading) {
        return <DashboardSkeleton />;
    }

    return (
        <div className="space-y-6 pb-6">
            <section
                className="rounded-2xl border px-5 py-5"
                style={{
                    borderColor: "var(--admin-border)",
                    background:
                        "linear-gradient(110deg, var(--admin-bg-card) 0%, color-mix(in oklab, var(--admin-secondary-light) 45%, white) 100%)",
                }}
            >
                <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--admin-text)" }}>
                    {getGreeting()}, {displayName}
                </h1>
                <p className="text-base mt-1.5" style={{ color: "var(--admin-text-muted)" }}>
                    Here&apos;s a quick snapshot of your store performance and pending work.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <Button asChild variant="outline" className="h-10 px-4">
                        <Link href="/dashboard/products/new" prefetch>
                            <Package className="w-4 h-4 mr-2" />
                            Add Product
                        </Link>
                    </Button>
                    <Button asChild className="h-10 px-4" style={{ background: "var(--admin-secondary)", color: "#fff" }}>
                        <Link href="/dashboard/orders/create" prefetch>
                            <Plus className="w-4 h-4 mr-2" />
                            Create Order
                        </Link>
                    </Button>
                </div>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <SummaryCard
                    title="Products"
                    value={stats.totalProducts}
                    subtitle={`${stats.activeProducts} active`}
                    chipBg="var(--admin-secondary-light)"
                    chipColor="var(--admin-secondary)"
                    icon={<Box className="w-5 h-5" />}
                    href="/dashboard/products"
                />
                <SummaryCard
                    title="Total Orders"
                    value={stats.totalOrders}
                    subtitle={`${stats.pendingOrders} pending`}
                    chipBg="var(--admin-info-light)"
                    chipColor="var(--admin-info-dark)"
                    icon={<ClipboardList className="w-5 h-5" />}
                    href="/dashboard/orders"
                />
                <SummaryCard
                    title="Pending Orders"
                    value={stats.pendingOrders}
                    subtitle="Need attention"
                    chipBg="var(--admin-warning-light)"
                    chipColor="var(--admin-warning-dark)"
                    icon={<Clock3 className="w-5 h-5" />}
                    href="/dashboard/orders"
                />
            </div>

            <section className="space-y-3">
                <h2 className="text-3xl font-semibold" style={{ color: "var(--admin-text)" }}>
                    Revenue
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
                    <Card className="border shadow-sm" style={{ borderColor: "var(--admin-border)" }}>
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                                        Revenue Trends
                                    </p>
                                    <div className="mt-2 flex items-baseline gap-2">
                                        <span className="text-4xl font-semibold" style={{ color: "var(--admin-text)" }}>
                                            {formatCurrency(stats.revenueAfterCommission)}
                                        </span>
                                        <span className="text-lg" style={{ color: "var(--admin-text-muted)" }}>
                                            Total Earnings
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 flex-wrap justify-end">
                                    <select
                                        className="h-9 px-3 rounded-md border text-sm bg-transparent"
                                        style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                        value={selectedRange}
                                        onChange={(event) => setSelectedRange(event.target.value as DashboardRangePreset)}
                                    >
                                        <option value="today">Today</option>
                                        <option value="yesterday">Yesterday</option>
                                        <option value="this_week">This Week</option>
                                        <option value="this_month">This Month</option>
                                        <option value="custom">Custom</option>
                                    </select>
                                    {selectedRange === "custom" && (
                                        <>
                                            <Input
                                                type="date"
                                                value={customFrom}
                                                onChange={(event) => setCustomFrom(event.target.value)}
                                                onClick={(e) => e.currentTarget.showPicker()}
                                                className="h-9 w-[150px]"
                                                max={customTo || todayISO}
                                            />
                                            <Input
                                                type="date"
                                                value={customTo}
                                                onChange={(event) => setCustomTo(event.target.value)}
                                                onClick={(e) => e.currentTarget.showPicker()}
                                                className="h-9 w-[150px]"
                                                min={customFrom}
                                                max={todayISO}
                                            />
                                        </>
                                    )}
                                </div>
                            </div>

                            <div
                                ref={chartRef}
                                className="mt-6 h-52 relative touch-none"
                                onMouseEnter={(event) => setActivePointFromClientX(event.clientX)}
                                onMouseMove={(event) => setActivePointFromClientX(event.clientX)}
                                onMouseLeave={() => setActivePointIndex(null)}
                                onTouchStart={(event) => {
                                    const touch = event.touches[0];
                                    if (touch) setActivePointFromClientX(touch.clientX);
                                }}
                                onTouchMove={(event) => {
                                    const touch = event.touches[0];
                                    if (touch) setActivePointFromClientX(touch.clientX);
                                }}
                                onTouchEnd={() => setActivePointIndex(null)}
                            >
                                <div className="absolute inset-0 flex flex-col justify-between">
                                    {yAxisLabels.map((value, index) => (
                                        <div key={index} className="flex items-center gap-3">
                                            <span className="text-xs w-8" style={{ color: "var(--admin-text-muted)" }}>
                                                {formatCompactAmount(value)}
                                            </span>
                                            <div className="h-px flex-1" style={{ background: "var(--admin-border-light)" }} />
                                        </div>
                                    ))}
                                </div>

                                {activePoint && (
                                    <div
                                        className="absolute z-20 -translate-x-1/2 rounded-md border px-2.5 py-1.5 text-xs shadow-sm pointer-events-none"
                                        style={{
                                            left: `${activePoint.x}%`,
                                            top: `${Math.max(activePoint.y - 14, 4)}%`,
                                            borderColor: "var(--admin-border)",
                                            background: "var(--admin-bg-card)",
                                            color: "var(--admin-text)",
                                        }}
                                    >
                                        <p style={{ color: "var(--admin-text-muted)" }}>{activePoint.dateLabel}</p>
                                        <p className="font-semibold">{formatCurrency(activePoint.value)}</p>
                                    </div>
                                )}

                                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                                    <defs>
                                        <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="var(--admin-secondary)" stopOpacity="0.2" />
                                            <stop offset="100%" stopColor="var(--admin-secondary)" stopOpacity="0" />
                                        </linearGradient>
                                    </defs>
                                    <polygon points={areaPoints} fill="url(#revenueFill)" />
                                    <polyline
                                        points={chartPoints}
                                        fill="none"
                                        stroke="var(--admin-secondary)"
                                        strokeWidth="0.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                    {activePoint && (
                                        <>
                                            <line
                                                x1={activePoint.x}
                                                y1="18"
                                                x2={activePoint.x}
                                                y2="88"
                                                stroke="var(--admin-secondary)"
                                                strokeOpacity="0.35"
                                                strokeDasharray="1.8 1.8"
                                                strokeWidth="0.5"
                                            />
                                            <circle
                                                cx={activePoint.x}
                                                cy={activePoint.y}
                                                r="1.7"
                                                fill="var(--admin-secondary)"
                                                stroke="white"
                                                strokeWidth="0.8"
                                            />
                                        </>
                                    )}
                                </svg>
                            </div>

                            <div className="mt-3 grid text-xs" style={{ color: "var(--admin-text-muted)", gridTemplateColumns: `repeat(${xAxisTickLabels.length || 1}, minmax(0, 1fr))` }}>
                                {xAxisTickLabels.map((label, index) => (
                                    <span
                                        key={`${label}-${index}`}
                                        className={index === xAxisTickLabels.length - 1 ? "text-right" : undefined}
                                    >
                                        {label}
                                    </span>
                                ))}
                            </div>
                            <p className="mt-2 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                Showing: {rangeOptionLabels[selectedRange]}
                            </p>
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        <RevenueMetricCard
                            title="Gross Revenue"
                            value={formatCurrency(stats.totalRevenue)}
                            subtitle="Total sales"
                            chipBg="var(--admin-info-light)"
                            chipColor="var(--admin-info-dark)"
                            icon={<Wallet className="w-5 h-5" />}
                            href="/dashboard/analytics"
                        />
                        <RevenueMetricCard
                            title="Commission"
                            value={formatCurrency(stats.totalCommission)}
                            subtitle="Platform fee"
                            chipBg="var(--admin-warning-light)"
                            chipColor="var(--admin-warning-dark)"
                            icon={<ArrowUpRight className="w-5 h-5" />}
                            href="/dashboard/analytics"
                        />
                        <RevenueMetricCard
                            title="Your Earnings"
                            value={formatCurrency(stats.revenueAfterCommission)}
                            subtitle="After commission"
                            chipBg="var(--admin-success-light)"
                            chipColor="var(--admin-success-dark)"
                            icon={<CircleCheck className="w-5 h-5" />}
                            href="/dashboard/analytics"
                        />
                    </div>
                </div>
            </section>
        </div>
    );
}
