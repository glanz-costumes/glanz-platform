/**
 * Orders List Page
 * View and manage customer orders with filtering and pagination
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useOrdersStore } from "@/stores/use-orders-store";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders";
import type { OrderStatus } from "@/domain/orders";

// Format currency
function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

// Format date
function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

// Status options for filter
const STATUS_OPTIONS: { value: OrderStatus | ""; label: string }[] = [
    { value: "", label: "All Statuses" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "processing", label: "Processing" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
    { value: "returned", label: "Returned" },
    { value: "refunded", label: "Refunded" },
];

// Stats Card Component
function StatsCard({
    title,
    value,
    icon,
    color,
}: {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    color: string;
}) {
    return (
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
            <div className="flex items-center gap-3">
                <div
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${color}15` }}
                >
                    <span style={{ color }}>{icon}</span>
                </div>
                <div>
                    <p className="text-xs sm:text-sm text-gray-500">{title}</p>
                    <p className="text-lg sm:text-2xl font-bold text-gray-900">{value}</p>
                </div>
            </div>
        </div>
    );
}

// Loading Skeleton
function OrdersSkeleton() {
    return (
        <div className="animate-pulse space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center gap-4">
                        <div className="h-4 bg-gray-200 rounded w-24" />
                        <div className="h-4 bg-gray-200 rounded w-32" />
                        <div className="h-4 bg-gray-200 rounded w-20" />
                        <div className="flex-1" />
                        <div className="h-6 bg-gray-200 rounded w-20" />
                    </div>
                </div>
            ))}
        </div>
    );
}

// Empty State
function EmptyState() {
    return (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                    />
                </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No orders found</h3>
            <p className="text-gray-500">Orders will appear here once customers start placing them.</p>
        </div>
    );
}

export default function OrdersPage() {
    const { orders, loading, filters, pagination, fetchOrders, setFilters, setPage } = useOrdersStore();

    const [searchInput, setSearchInput] = React.useState(filters.search);
    const searchTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

    // Fetch orders on mount
    React.useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    // Debounced search
    React.useEffect(() => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            if (searchInput !== filters.search) {
                setFilters({ search: searchInput });
            }
        }, 300);

        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, [searchInput, filters.search, setFilters]);

    // Calculate stats from current orders (simplified - in production would come from API)
    const stats = React.useMemo(() => {
        const pendingCount = orders.filter((o) => o.status === "pending").length;
        const processingCount = orders.filter((o) => o.status === "processing").length;
        const todayOrders = orders.filter((o) => {
            const orderDate = new Date(o.created_at).toDateString();
            const today = new Date().toDateString();
            return orderDate === today;
        }).length;

        return {
            total: pagination.total,
            pending: pendingCount,
            processing: processingCount,
            today: todayOrders,
        };
    }, [orders, pagination.total]);

    // Clear filters
    const handleClearFilters = () => {
        setSearchInput("");
        setFilters({
            status: undefined,
            search: "",
            dateFrom: undefined,
            dateTo: undefined,
        });
    };

    const hasActiveFilters = filters.status || filters.search || filters.dateFrom || filters.dateTo;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Orders</h1>
                <p className="text-gray-500 mt-1">Manage and track customer orders</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <StatsCard
                    title="Total Orders"
                    value={stats.total}
                    color="#6366f1"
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
                    title="Pending"
                    value={stats.pending}
                    color="#f59e0b"
                    icon={
                        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                    }
                />
                <StatsCard
                    title="Processing"
                    value={stats.processing}
                    color="#8b5cf6"
                    icon={
                        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                    title="Today's Orders"
                    value={stats.today}
                    color="#10b981"
                    icon={
                        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                        </svg>
                    }
                />
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex flex-col sm:flex-row gap-3">
                    {/* Search */}
                    <div className="flex-1 relative">
                        <svg
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                            />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search by order number..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>

                    {/* Status Filter */}
                    <select
                        value={filters.status || ""}
                        onChange={(e) => setFilters({ status: e.target.value ? (e.target.value as OrderStatus) : undefined })}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                        {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    {/* Date From */}
                    <input
                        type="date"
                        value={filters.dateFrom || ""}
                        onChange={(e) => setFilters({ dateFrom: e.target.value || undefined })}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="From date"
                    />

                    {/* Date To */}
                    <input
                        type="date"
                        value={filters.dateTo || ""}
                        onChange={(e) => setFilters({ dateTo: e.target.value || undefined })}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="To date"
                    />

                    {/* Clear Filters */}
                    {hasActiveFilters && (
                        <button
                            onClick={handleClearFilters}
                            className="px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {/* Orders List */}
            {loading ? (
                <OrdersSkeleton />
            ) : orders.length === 0 ? (
                <EmptyState />
            ) : (
                <>
                    {/* Desktop Table */}
                    <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Order
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Customer
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Date
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Items
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Total
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Payment
                                    </th>
                                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {orders.map((order) => (
                                    <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/dashboard/orders/${order.id}`}
                                                className="font-medium text-blue-600 hover:text-blue-800"
                                            >
                                                #{order.order_number}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div>
                                                <p className="font-medium text-gray-900 truncate max-w-[150px]">
                                                    {order.customer?.full_name || "—"}
                                                </p>
                                                <p className="text-sm text-gray-500 truncate max-w-[150px]">
                                                    {order.customer?.email}
                                                </p>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-gray-600">{formatDate(order.created_at)}</td>
                                        <td className="px-4 py-3 text-gray-600">{order.items_count || order.order_items?.length || 0}</td>
                                        <td className="px-4 py-3 font-medium text-gray-900">
                                            {formatCurrency(order.total_amount)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <OrderStatusBadge status={order.status} size="sm" />
                                        </td>
                                        <td className="px-4 py-3">
                                            {order.payments?.[0] && (
                                                <PaymentStatusBadge status={order.payments[0].status} size="sm" />
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Link
                                                href={`/dashboard/orders/${order.id}`}
                                                className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                                            >
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="md:hidden space-y-3">
                        {orders.map((order) => (
                            <Link
                                key={order.id}
                                href={`/dashboard/orders/${order.id}`}
                                className="block bg-white rounded-xl border border-gray-200 p-4 hover:border-blue-300 transition-colors"
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="font-medium text-blue-600">#{order.order_number}</span>
                                    <OrderStatusBadge status={order.status} size="sm" />
                                </div>
                                <div className="space-y-1 text-sm">
                                    <p className="text-gray-900 font-medium">
                                        {order.customer?.full_name || "Unknown Customer"}
                                    </p>
                                    <div className="flex items-center justify-between text-gray-500">
                                        <span>{formatDate(order.created_at)}</span>
                                        <span>{order.items_count || order.order_items?.length || 0} items</span>
                                    </div>
                                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                                        <span className="font-semibold text-gray-900">
                                            {formatCurrency(order.total_amount)}
                                        </span>
                                        {order.payments?.[0] && (
                                            <PaymentStatusBadge status={order.payments[0].status} size="sm" />
                                        )}
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 px-4 py-3">
                            <p className="text-sm text-gray-500">
                                Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
                                {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}{" "}
                                orders
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setPage(pagination.page - 1)}
                                    disabled={pagination.page === 1}
                                    className="px-3 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Previous
                                </button>
                                <span className="px-3 py-1.5 text-sm font-medium bg-blue-50 text-blue-600 rounded">
                                    {pagination.page}
                                </span>
                                <button
                                    onClick={() => setPage(pagination.page + 1)}
                                    disabled={pagination.page === pagination.totalPages}
                                    className="px-3 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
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
