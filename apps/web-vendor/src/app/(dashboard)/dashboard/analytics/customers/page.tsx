/**
 * Customer Insights Page
 * Shows analytics about customers who have purchased from this vendor
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";
import { useAuth } from "@/lib/auth-provider";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";

interface CustomerStats {
    totalCustomers: number;
    repeatCustomers: number;
    averageOrderValue: number;
    totalRevenue: number;
}

interface TopCustomer {
    id: string;
    name: string;
    totalOrders: number;
    totalSpent: number;
    lastOrderDate: string;
}

interface CityStats {
    city: string;
    orderCount: number;
    revenue: number;
}

// Stats Card Component
function StatsCard({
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
        info: { bg: "rgba(59, 130, 246, 0.1)", icon: "#3b82f6" },
    };

    return (
        <div className="rounded-xl p-6" style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
                        {title}
                    </p>
                    <p className="mt-2 text-3xl font-bold" style={{ color: "var(--admin-text)" }}>
                        {value}
                    </p>
                    {subtitle && (
                        <p className="mt-1 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                            {subtitle}
                        </p>
                    )}
                </div>
                <div className="p-3 rounded-xl" style={{ background: colors[color].bg }}>
                    <div style={{ color: colors[color].icon }}>{icon}</div>
                </div>
            </div>
        </div>
    );
}

export default function CustomerInsightsPage() {
    const { user } = useAuth();
    const fetchVendorId = useVendorIdStore((state) => state.fetchVendorId);
    const vendorId = useVendorIdStore((state) => state.vendorId);
    
    const [stats, setStats] = React.useState<CustomerStats>({
        totalCustomers: 0,
        repeatCustomers: 0,
        averageOrderValue: 0,
        totalRevenue: 0,
    });
    const [topCustomers, setTopCustomers] = React.useState<TopCustomer[]>([]);
    const [cityStats, setCityStats] = React.useState<CityStats[]>([]);
    const [loading, setLoading] = React.useState(true);

    // Fetch vendor ID on mount
    React.useEffect(() => {
        fetchVendorId();
    }, [fetchVendorId]);

    // Fetch customer insights when vendor ID is available
    const fetchCustomerInsights = React.useCallback(async () => {
        try {
            const supabase = createBrowserClient();

            // Use cached vendor ID or fetch if not available
            const currentVendorId = vendorId || (await fetchVendorId());

            if (!currentVendorId) {
                setLoading(false);
                return;
            }

            // Fetch orders with customer and shipping info
            const { data: orders } = await supabase
                .from("orders")
                .select(`
                    id,
                    customer_id,
                    total_amount,
                    created_at,
                    shipping_address,
                    users:customer_id (
                        id,
                        full_name,
                        email
                    )
                `)
                .eq("vendor_id", currentVendorId)
                .order("created_at", { ascending: false });

            if (!orders || orders.length === 0) {
                setLoading(false);
                return;
            }

            // Calculate customer stats
            const customerMap = new Map<string, { orders: number; spent: number; name: string; lastOrder: string }>();

            orders.forEach((order) => {
                const customerId = order.customer_id;
                // Supabase returns users as object for .single() join, handle properly
                const customerInfo = order.users as unknown as { id: string; full_name: string; email: string } | null;
                const existing = customerMap.get(customerId);

                if (existing) {
                    existing.orders += 1;
                    existing.spent += order.total_amount || 0;
                } else {
                    customerMap.set(customerId, {
                        orders: 1,
                        spent: order.total_amount || 0,
                        name: customerInfo?.full_name || customerInfo?.email?.split("@")[0] || "Customer",
                        lastOrder: order.created_at,
                    });
                }
            });

            const totalCustomers = customerMap.size;
            const repeatCustomers = Array.from(customerMap.values()).filter((c) => c.orders >= 2).length;
            const totalRevenue = orders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
            const averageOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

            setStats({
                totalCustomers,
                repeatCustomers,
                averageOrderValue,
                totalRevenue,
            });

            // Top customers
            const topCustomersList = Array.from(customerMap.entries())
                .map(([id, data]) => ({
                    id,
                    name: maskName(data.name),
                    totalOrders: data.orders,
                    totalSpent: data.spent,
                    lastOrderDate: data.lastOrder,
                }))
                .sort((a, b) => b.totalSpent - a.totalSpent)
                .slice(0, 10);

            setTopCustomers(topCustomersList);

            // City stats from shipping addresses
            const cityMap = new Map<string, { orders: number; revenue: number }>();
            orders.forEach((order) => {
                const address = order.shipping_address as { city?: string } | null;
                const city = address?.city || "Unknown";
                const existing = cityMap.get(city);
                if (existing) {
                    existing.orders += 1;
                    existing.revenue += order.total_amount || 0;
                } else {
                    cityMap.set(city, { orders: 1, revenue: order.total_amount || 0 });
                }
            });

            const cityStatsList = Array.from(cityMap.entries())
                .map(([city, data]) => ({
                    city,
                    orderCount: data.orders,
                    revenue: data.revenue,
                }))
                .sort((a, b) => b.revenue - a.revenue)
                .slice(0, 5);

            setCityStats(cityStatsList);
        } catch (error) {
            console.error("Customer insights fetch error:", error);
        } finally {
            setLoading(false);
        }
    }, [vendorId, fetchVendorId]);

    // Fetch customer insights when vendor ID is available
    React.useEffect(() => {
        if (vendorId) {
            fetchCustomerInsights();
        }
    }, [vendorId, fetchCustomerInsights]);

    // Mask customer name for privacy (show first 2 chars + ***)
    const maskName = (name: string): string => {
        if (!name || name.length <= 2) return name;
        return name.substring(0, 2) + "***";
    };

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(amount);
    };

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
            <div className="mb-8">
                <div className="flex items-center gap-2 text-sm mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    <Link href="/dashboard" className="hover:underline">
                        Dashboard
                    </Link>
                    <span>/</span>
                    <Link href="/dashboard/analytics" className="hover:underline">
                        Analytics
                    </Link>
                    <span>/</span>
                    <span style={{ color: "var(--admin-text)" }}>Customer Insights</span>
                </div>
                <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                    Customer Insights
                </h1>
                <p style={{ color: "var(--admin-text-muted)" }}>
                    Understand your customer base and purchase patterns
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatsCard
                    title="Total Customers"
                    value={stats.totalCustomers}
                    subtitle="Unique buyers"
                    color="primary"
                    icon={
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                            />
                        </svg>
                    }
                />
                <StatsCard
                    title="Repeat Customers"
                    value={stats.repeatCustomers}
                    subtitle={`${stats.totalCustomers > 0 ? Math.round((stats.repeatCustomers / stats.totalCustomers) * 100) : 0}% retention`}
                    color="success"
                    icon={
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                        </svg>
                    }
                />
                <StatsCard
                    title="Avg. Order Value"
                    value={formatCurrency(stats.averageOrderValue)}
                    subtitle="Per transaction"
                    color="info"
                    icon={
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                            />
                        </svg>
                    }
                />
                <StatsCard
                    title="Total Revenue"
                    value={formatCurrency(stats.totalRevenue)}
                    subtitle="From all customers"
                    color="warning"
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
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Top Customers Table */}
                <div
                    className="lg:col-span-2 rounded-xl p-6"
                    style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
                >
                    <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                        Top Customers
                    </h2>

                    {topCustomers.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr style={{ borderBottom: "1px solid var(--admin-border)" }}>
                                        <th
                                            className="text-left py-3 px-2 text-sm font-medium"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Customer
                                        </th>
                                        <th
                                            className="text-center py-3 px-2 text-sm font-medium"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Orders
                                        </th>
                                        <th
                                            className="text-right py-3 px-2 text-sm font-medium"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Total Spent
                                        </th>
                                        <th
                                            className="text-right py-3 px-2 text-sm font-medium hidden sm:table-cell"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Last Order
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {topCustomers.map((customer, index) => (
                                        <tr
                                            key={customer.id}
                                            style={{ borderBottom: "1px solid var(--admin-border)" }}
                                        >
                                            <td className="py-3 px-2">
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium"
                                                        style={{
                                                            background: "var(--admin-secondary)",
                                                            color: "#fff",
                                                        }}
                                                    >
                                                        {index + 1}
                                                    </div>
                                                    <span style={{ color: "var(--admin-text)" }}>{customer.name}</span>
                                                </div>
                                            </td>
                                            <td className="text-center py-3 px-2" style={{ color: "var(--admin-text)" }}>
                                                {customer.totalOrders}
                                            </td>
                                            <td
                                                className="text-right py-3 px-2 font-medium"
                                                style={{ color: "var(--admin-success)" }}
                                            >
                                                {formatCurrency(customer.totalSpent)}
                                            </td>
                                            <td
                                                className="text-right py-3 px-2 hidden sm:table-cell"
                                                style={{ color: "var(--admin-text-muted)" }}
                                            >
                                                {formatDate(customer.lastOrderDate)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <svg
                                className="w-12 h-12 mx-auto mb-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="var(--admin-text-muted)"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                            </svg>
                            <p style={{ color: "var(--admin-text-muted)" }}>No customer data yet</p>
                            <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                                Customer insights will appear after you receive orders
                            </p>
                        </div>
                    )}
                </div>

                {/* Top Cities */}
                <div
                    className="rounded-xl p-6"
                    style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
                >
                    <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                        Top Locations
                    </h2>

                    {cityStats.length > 0 ? (
                        <div className="space-y-4">
                            {cityStats.map((city, index) => (
                                <div key={city.city}>
                                    <div className="flex items-center justify-between mb-1">
                                        <span style={{ color: "var(--admin-text)" }}>{city.city}</span>
                                        <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                            {city.orderCount} orders
                                        </span>
                                    </div>
                                    <div
                                        className="h-2 rounded-full overflow-hidden"
                                        style={{ background: "var(--admin-border)" }}
                                    >
                                        <div
                                            className="h-full rounded-full transition-all"
                                            style={{
                                                width: `${(city.revenue / (cityStats[0]?.revenue || 1)) * 100}%`,
                                                background:
                                                    index === 0
                                                        ? "var(--admin-secondary)"
                                                        : index === 1
                                                          ? "var(--admin-success)"
                                                          : "var(--admin-warning)",
                                            }}
                                        />
                                    </div>
                                    <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                                        {formatCurrency(city.revenue)} revenue
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <svg
                                className="w-10 h-10 mx-auto mb-3"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="var(--admin-text-muted)"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                />
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                            </svg>
                            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                No location data yet
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Customer Insights Tips */}
            <div
                className="mt-6 rounded-xl p-6"
                style={{ background: "rgba(45, 51, 148, 0.1)", border: "1px solid var(--admin-secondary)" }}
            >
                <div className="flex items-start gap-3">
                    <svg
                        className="w-5 h-5 mt-0.5 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="var(--admin-secondary)"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                    </svg>
                    <div>
                        <h3 className="font-medium" style={{ color: "var(--admin-secondary)" }}>
                            Tips to improve customer retention
                        </h3>
                        <ul className="mt-2 text-sm space-y-1" style={{ color: "var(--admin-text-muted)" }}>
                            <li>• Offer discounts to repeat customers</li>
                            <li>• Respond quickly to customer inquiries</li>
                            <li>• Ensure timely delivery and quality products</li>
                            <li>• Consider special offers for top locations</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
