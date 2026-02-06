/**
 * Orders List Page
 * Clean, professional order management with stats, filters, and list
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useOrdersQuery, useOrdersStatsQuery, usePrefetchOrdersNextPage } from "@/lib/hooks/use-orders-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { usePagePerformance } from "@/lib/hooks/use-page-performance";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders";
import type { OrderStatus, OrderFilters } from "@/domain/orders";

function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

const STATUS_OPTIONS: { value: OrderStatus | ""; label: string }[] = [
    { value: "", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "processing", label: "Processing" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
    { value: "returned", label: "Returned" },
    { value: "refunded", label: "Refunded" },
];

const cardStyle = {
    background: "var(--admin-bg-card)",
    border: "1px solid var(--admin-border)",
    borderRadius: "12px",
    boxShadow: "var(--admin-shadow-sm)",
};

export default function OrdersPage() {
    usePagePerformance();
    const fetchVendorId = useVendorIdStore((s) => s.fetchVendorId);
    React.useEffect(() => {
        fetchVendorId();
    }, [fetchVendorId]);

    const [searchInput, setSearchInput] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState<OrderStatus | undefined>(undefined);
    const [dateFrom, setDateFrom] = React.useState<string | undefined>(undefined);
    const [dateTo, setDateTo] = React.useState<string | undefined>(undefined);
    const [page, setPage] = React.useState(1);

    const [debouncedSearch, setDebouncedSearch] = React.useState<string | undefined>(undefined);
    React.useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(searchInput || undefined);
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [searchInput]);

    const filters: OrderFilters = React.useMemo(
        () => ({
            status: statusFilter,
            search: debouncedSearch,
            dateFrom,
            dateTo,
            page,
            limit: 20,
        }),
        [statusFilter, debouncedSearch, dateFrom, dateTo, page]
    );

    const { data, isLoading, error, isPlaceholderData, refetch } = useOrdersQuery(filters);
    const { data: orderStats, isLoading: statsLoading } = useOrdersStatsQuery({
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
    });
    const prefetchOrdersNextPage = usePrefetchOrdersNextPage();

    const orders = data?.orders || [];
    const pagination = data?.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 };

    const loading = isLoading && !isPlaceholderData;
    React.useEffect(() => {
        if (orders.length > 0 && pagination.page < pagination.totalPages) {
            prefetchOrdersNextPage(filters);
        }
    }, [orders.length, pagination.page, pagination.totalPages, prefetchOrdersNextPage, filters]);

    React.useEffect(() => {
        let t: ReturnType<typeof setTimeout> | null = null;
        const handler = () => {
            if (t) clearTimeout(t);
            t = setTimeout(() => refetch(), 300);
        };
        if (typeof window !== "undefined") {
            window.addEventListener("order-status-updated" as any, handler);
        }
        return () => {
            if (t) clearTimeout(t);
            if (typeof window !== "undefined") {
                window.removeEventListener("order-status-updated" as any, handler);
            }
        };
    }, [refetch]);

    const stats = orderStats
        ? {
            total: orderStats.totalOrders,
            pending: orderStats.pendingOrders,
            totalRevenue: orderStats.totalRevenue,
            totalCommission: orderStats.totalCommission,
            revenueAfterCommission: orderStats.revenueAfterCommission,
        }
        : { total: 0, pending: 0, totalRevenue: 0, totalCommission: 0, revenueAfterCommission: 0 };

    const handleClearFilters = React.useCallback(() => {
        setSearchInput("");
        setStatusFilter(undefined);
        setDateFrom(undefined);
        setDateTo(undefined);
        setPage(1);
    }, []);

    const hasActiveFilters = !!(statusFilter || searchInput || dateFrom || dateTo);

    if (error) {
        return (
            <div style={{ ...cardStyle, padding: "2rem", textAlign: "center" }}>
                <p className="font-medium" style={{ color: "var(--admin-error)" }}>
                    Failed to load orders
                </p>
                <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                    {error instanceof Error ? error.message : "Something went wrong."}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-8">
            {/* Page header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight" style={{ color: "var(--admin-text)" }}>
                        Orders
                    </h1>
                    <p className="text-sm mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
                        View and manage customer orders
                    </p>
                </div>
                <Link
                    href="/dashboard/orders/create"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
                    style={{ background: "var(--admin-secondary)", color: "#fff" }}
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Create order
                </Link>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                {statsLoading
                    ? [...Array(5)].map((_, i) => (
                        <div key={i} style={{ ...cardStyle, padding: "1rem 1.25rem" }} className="animate-pulse">
                            <div className="h-3 rounded w-2/3 mb-2" style={{ background: "var(--admin-border)" }} />
                            <div className="h-7 rounded w-1/2" style={{ background: "var(--admin-border)" }} />
                        </div>
                    ))
                    : (
                        <>
                            {[
                                { title: "Total orders", value: stats.total, icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", color: "var(--admin-secondary)" },
                                { title: "Pending", value: stats.pending, icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z", color: "var(--admin-warning)" },
                                { title: "Total revenue", value: formatCurrency(stats.totalRevenue), icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z", color: "var(--admin-info)" },
                                { title: "Commission", value: formatCurrency(stats.totalCommission), icon: "M13 17h8m0 0V9m0 8l-8-8-4 4-6-6", color: "var(--admin-warning)" },
                                { title: "After commission", value: formatCurrency(stats.revenueAfterCommission), icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z", color: "var(--admin-success)" },
                            ].map(({ title, value, icon, color }) => (
                                <div key={title} style={{ ...cardStyle, padding: "1rem 1.25rem" }}>
                                    <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: "var(--admin-text-muted)" }}>
                                        {title}
                                    </p>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-lg font-semibold truncate" style={{ color: "var(--admin-text)" }}>
                                            {value}
                                        </span>
                                        <span style={{ color }} className="shrink-0">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                                            </svg>
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </>
                    )}
            </div>

            {/* Filters */}
            <div style={{ ...cardStyle, padding: "1rem 1.25rem" }}>
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center">
                    <div className="flex-1 relative">
                        <svg
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                            style={{ color: "var(--admin-text-muted)" }}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search by order number..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 rounded-lg text-sm border outline-none focus:ring-2 transition-shadow"
                            style={{
                                background: "var(--admin-bg)",
                                borderColor: "var(--admin-border)",
                                color: "var(--admin-text)",
                            }}
                        />
                    </div>
                    <select
                        value={statusFilter || ""}
                        onChange={(e) => {
                            setStatusFilter(e.target.value ? (e.target.value as OrderStatus) : undefined);
                            setPage(1);
                        }}
                        className="px-3 py-2 rounded-lg text-sm border outline-none focus:ring-2 min-w-[140px]"
                        style={{
                            background: "var(--admin-bg)",
                            borderColor: "var(--admin-border)",
                            color: "var(--admin-text)",
                        }}
                    >
                        {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                    <input
                        type="date"
                        value={dateFrom || ""}
                        onChange={(e) => { setDateFrom(e.target.value || undefined); setPage(1); }}
                        className="px-3 py-2 rounded-lg text-sm border outline-none focus:ring-2"
                        style={{
                            background: "var(--admin-bg)",
                            borderColor: "var(--admin-border)",
                            color: "var(--admin-text)",
                        }}
                    />
                    <input
                        type="date"
                        value={dateTo || ""}
                        onChange={(e) => { setDateTo(e.target.value || undefined); setPage(1); }}
                        className="px-3 py-2 rounded-lg text-sm border outline-none focus:ring-2"
                        style={{
                            background: "var(--admin-bg)",
                            borderColor: "var(--admin-border)",
                            color: "var(--admin-text)",
                        }}
                    />
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={handleClearFilters}
                            className="text-sm font-medium py-2 px-3 rounded-lg transition-colors"
                            style={{ color: "var(--admin-text-muted)" }}
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            </div>

            {/* List */}
            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} style={{ ...cardStyle, padding: "1.25rem 1.5rem" }} className="animate-pulse">
                            <div className="flex items-center gap-4">
                                <div className="h-5 rounded w-28" style={{ background: "var(--admin-border)" }} />
                                <div className="h-4 rounded flex-1 max-w-[200px]" style={{ background: "var(--admin-border)" }} />
                                <div className="h-4 rounded w-20" style={{ background: "var(--admin-border)" }} />
                                <div className="h-6 rounded w-16 ml-auto" style={{ background: "var(--admin-border)" }} />
                            </div>
                        </div>
                    ))}
                </div>
            ) : orders.length === 0 ? (
                <div style={{ ...cardStyle, padding: "3rem 2rem", textAlign: "center" }}>
                    <div
                        className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center"
                        style={{ background: "var(--admin-bg)" }}
                    >
                        <svg className="w-7 h-7" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                    </div>
                    <h3 className="font-semibold mb-1" style={{ color: "var(--admin-text)" }}>
                        No orders yet
                    </h3>
                    <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        Orders will appear here when customers place them.
                    </p>
                </div>
            ) : (
                <>
                    {/* Desktop table */}
                    <div className="hidden md:block overflow-hidden" style={{ ...cardStyle }}>
                        <table className="w-full">
                            <thead>
                                <tr style={{ background: "var(--admin-bg)" }}>
                                    {["Order", "Customer", "Date", "Items", "Amount", "Status", "Payment", ""].map((label) => (
                                        <th
                                            key={label}
                                            className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider"
                                            style={{ color: "var(--admin-text-muted)", borderBottom: "1px solid var(--admin-border)" }}
                                        >
                                            {label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="transition-colors hover:bg-[var(--admin-bg)]"
                                        style={{ borderBottom: "1px solid var(--admin-border)" }}
                                    >
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/dashboard/orders/${order.id}`}
                                                className="font-medium text-sm hover:underline"
                                                style={{ color: "var(--admin-secondary)" }}
                                            >
                                                #{order.order_number}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="min-w-0 max-w-[180px]">
                                                <p className="text-sm font-medium truncate" style={{ color: "var(--admin-text)" }}>
                                                    {order.customer?.full_name || "—"}
                                                </p>
                                                <p className="text-xs truncate" style={{ color: "var(--admin-text-muted)" }}>
                                                    {order.customer?.email}
                                                </p>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                            {formatDate(order.created_at)}
                                        </td>
                                        <td className="px-4 py-3 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                            {order.items_count ?? order.order_items?.length ?? 0}
                                        </td>
                                        <td className="px-4 py-3 text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                                            {formatCurrency(order.total_amount)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <OrderStatusBadge status={order.status} size="sm" />
                                        </td>
                                        <td className="px-4 py-3">
                                            {order.payments?.[0] ? (
                                                <PaymentStatusBadge status={order.payments[0].status} size="sm" />
                                            ) : (
                                                <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Link
                                                href={`/dashboard/orders/${order.id}`}
                                                className="text-sm font-medium hover:underline"
                                                style={{ color: "var(--admin-secondary)" }}
                                            >
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="md:hidden space-y-3">
                        {orders.map((order) => (
                            <Link
                                key={order.id}
                                href={`/dashboard/orders/${order.id}`}
                                style={cardStyle}
                                className="block p-4 transition-shadow hover:shadow-md"
                            >
                                <div className="flex items-start justify-between gap-3 mb-3">
                                    <span className="font-semibold" style={{ color: "var(--admin-secondary)" }}>
                                        #{order.order_number}
                                    </span>
                                    <OrderStatusBadge status={order.status} size="sm" />
                                </div>
                                <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                    {order.customer?.full_name || "Customer"}
                                </p>
                                <p className="text-xs mb-3" style={{ color: "var(--admin-text-muted)" }}>
                                    {formatDate(order.created_at)} · {order.items_count ?? order.order_items?.length ?? 0} items
                                </p>
                                <div className="flex items-center justify-between pt-3" style={{ borderTop: "1px solid var(--admin-border)" }}>
                                    <span className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                        {formatCurrency(order.total_amount)}
                                    </span>
                                    {order.payments?.[0] ? (
                                        <PaymentStatusBadge status={order.payments[0].status} size="sm" />
                                    ) : null}
                                </div>
                            </Link>
                        ))}
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div
                            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1"
                            style={{ color: "var(--admin-text-muted)" }}
                        >
                            <p className="text-sm">
                                Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                            </p>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page <= 1}
                                    className="px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
                                    style={{ color: "var(--admin-text)", background: "var(--admin-bg)" }}
                                >
                                    Previous
                                </button>
                                <span
                                    className="px-3 py-2 rounded-lg text-sm font-medium"
                                    style={{ background: "var(--admin-secondary)", color: "#fff" }}
                                >
                                    {pagination.page}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                                    disabled={page >= pagination.totalPages}
                                    className="px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
                                    style={{ color: "var(--admin-text)", background: "var(--admin-bg)" }}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
