/**
 * Orders List Page
 * Clean, professional order management with stats, filters, and list
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { Search, X, Download, Info, Loader2 } from "lucide-react";
// import { Plus } from "lucide-react"; // Commented out - order creation disabled
import { useOrdersQuery, useOrdersStatsQuery, usePrefetchOrdersNextPage } from "@/lib/hooks/use-orders-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { useVendorStore } from "@/stores/use-vendor-store";
import { usePagePerformance } from "@/lib/hooks/use-page-performance";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders";
import { DateRangePicker } from "@/components/orders/date-range-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { OrderStatus, OrderFilters } from "@/domain/orders";
import { OrdersService } from "@/domain/orders";
import { generateInvoicePDF, generateVendorLabelPDF } from "@/lib/generate-invoice";
import { toast } from "sonner";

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

const STATUS_OPTIONS: { value: OrderStatus | "all"; label: string }[] = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "processing", label: "Processing" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
    { value: "returned", label: "Returned" },
    { value: "refunded", label: "Refunded" },
];



export default function OrdersPage() {
    usePagePerformance();
    const fetchVendorId = useVendorIdStore((s) => s.fetchVendorId);
    const vendor = useVendorStore((state) => state.vendor);
    React.useEffect(() => {
        fetchVendorId();
    }, [fetchVendorId]);

    const [searchInput, setSearchInput] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState<OrderStatus | undefined>(undefined);
    const [dateRange, setDateRange] = React.useState<{ from?: Date; to?: Date } | undefined>(undefined);
    const [page, setPage] = React.useState(1);
    const [sortBy, setSortBy] = React.useState<"created_at" | "total_amount" | "order_number">("created_at");
    const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("desc");
    const [downloadingInvoiceId, setDownloadingInvoiceId] = React.useState<string | null>(null);

    const [debouncedSearch, setDebouncedSearch] = React.useState<string | undefined>(undefined);
    
    // Debounce search input for better performance
    React.useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(searchInput?.trim() || undefined);
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [searchInput]);

    // Convert Date objects to YYYY-MM-DD strings using local time (not UTC)
    // This prevents timezone issues where selecting Feb 11 becomes Feb 10 in UTC
    const dateFromString = React.useMemo(() => {
        if (!dateRange?.from) return undefined;
        const year = dateRange.from.getFullYear();
        const month = String(dateRange.from.getMonth() + 1).padStart(2, '0');
        const day = String(dateRange.from.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }, [dateRange?.from]);

    const dateToString = React.useMemo(() => {
        if (!dateRange?.to) return undefined;
        const year = dateRange.to.getFullYear();
        const month = String(dateRange.to.getMonth() + 1).padStart(2, '0');
        const day = String(dateRange.to.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }, [dateRange?.to]);

    const filters: OrderFilters = React.useMemo(
        () => {
            const filterObj = {
                status: statusFilter,
                search: debouncedSearch,
                dateFrom: dateFromString,
                dateTo: dateToString,
                page,
                limit: 20,
                sortBy,
                sortOrder,
            };
            // Debug logging
            if (process.env.NODE_ENV === "development") {
                console.log("[Orders Page] Filters:", filterObj);
            }
            return filterObj;
        },
        [statusFilter, debouncedSearch, dateFromString, dateToString, page, sortBy, sortOrder]
    );

    const { data, isLoading, error, isPlaceholderData, refetch } = useOrdersQuery(filters);
    // Stats should always show all-time data, not filtered
    const { data: orderStats, isLoading: statsLoading } = useOrdersStatsQuery();
    const prefetchOrdersNextPage = usePrefetchOrdersNextPage();

    const orders = data?.orders || [];
    const pagination = data?.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 };

    const loading = isLoading && !isPlaceholderData;
    React.useEffect(() => {
        if (orders.length > 0 && pagination.page < pagination.totalPages) {
            prefetchOrdersNextPage(filters);
        }
    }, [orders.length, pagination.page, pagination.totalPages, prefetchOrdersNextPage, filters]);

    // Listen for order status updates and refetch immediately
    // React Query cache invalidation from mutation should handle this,
    // but we keep this as a fallback for immediate UI updates
    React.useEffect(() => {
        const handler = () => {
            // Refetch immediately without debounce for instant updates
            refetch();
        };
        if (typeof window !== "undefined") {
            window.addEventListener("order-status-updated", handler);
        }
        return () => {
            if (typeof window !== "undefined") {
                window.removeEventListener("order-status-updated", handler);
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
            availableStatuses: orderStats.availableStatuses || [],
        }
        : { total: 0, pending: 0, totalRevenue: 0, totalCommission: 0, revenueAfterCommission: 0, availableStatuses: [] };

    // Check if invoice is ready (payment completed)
    const isInvoiceReady = (order: any) => {
        const payment = order.payments?.[0];
        return payment?.status === "completed";
    };

    // Handle invoice download — fetch full order detail, then generate locally
    const handleDownloadInvoice = async (orderId: string, orderNumber: string) => {
        try {
            setDownloadingInvoiceId(orderId);

            // 1. Fetch full order detail from vendor API using domain service
            // This use apiRequest internally which omits cookies to avoid 431 Header Too Large error
            const order = await OrdersService.getOrder(orderId);
            if (!order) throw new Error("Failed to fetch order details");

            // 2. Generate PDF locally using jsPDF - Using new 2-page Vendor Label
            const blob = await generateVendorLabelPDF({
                id: order.id,
                order_number: order.order_number,
                invoice_number: order.invoice_number,
                created_at: order.created_at,
                total_amount: order.total_amount,
                subtotal: order.subtotal,
                tax_amount: order.tax_amount,
                shipping_amount: order.shipping_amount,
                discount_amount: order.discount_amount,
                tracking_number: order.tracking_number,
                awb_id: order.awb_id || order.tracking_number,
                weight: order.weight,
                delivery_station: order.delivery_station,
                sector: order.sector,
                sort_zone: order.sort_zone,
                label_size: order.label_size,
                estimated_delivery_date: order.estimated_delivery_date,
                shipped_at: order.shipped_at,
                payment_method: order.payments?.[0]?.gateway,
                payment_transaction_id: order.payments?.[0]?.transaction_id,
                payment_date: order.payments?.[0]?.paid_at,
                coupon_code: order.coupon?.code,
                coupon_name: order.coupon?.name,
                order_items: order.order_items || [],
                shipping_address: order.shipping_address || undefined,
                customer: order.customer || undefined,
                vendor: vendor ? {
                    store_name: vendor.store_name,
                    address_line1: vendor.address_line1,
                    address_line2: vendor.address_line2,
                    city: vendor.city,
                    state: vendor.state,
                    pincode: vendor.pincode,
                    gst_number: vendor.gst_number,
                    pan_number: vendor.pan_number,
                } : undefined,
            });

            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `Invoice-${order.invoice_number || orderNumber}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Also open in new tab
            setTimeout(() => {
                window.open(url, "_blank");
            }, 100);

            toast.success("Invoice downloaded successfully");
        } catch (error) {
            console.error("Invoice download error:", error);
            const errorMessage = error instanceof Error ? error.message : "Failed to download invoice";
            toast.error(errorMessage);
        } finally {
            setDownloadingInvoiceId(null);
        }
    };

    const handleClearFilters = React.useCallback(() => {
        setSearchInput("");
        setStatusFilter(undefined);
        setDateRange(undefined);
        setPage(1);
        setSortBy("created_at");
        setSortOrder("desc");
    }, []);

    const hasActiveFilters = !!(statusFilter || searchInput || dateRange?.from || dateRange?.to);
    
    // Max date is today
    const maxDate = React.useMemo(() => new Date(), []);

    if (error) {
        return (
            <Card className="p-8 text-center">
                <CardContent>
                    <p className="font-medium text-destructive">
                        Failed to load orders
                    </p>
                    <p className="text-sm mt-1 text-muted-foreground">
                        {error instanceof Error ? error.message : "Something went wrong."}
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <TooltipProvider>
            <div className="space-y-6 pb-8">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Orders</h1>

            {/* Stats row */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                {statsLoading
                    ? [...Array(5)].map((_, i) => (
                        <Card key={i} className="p-4">
                            <CardContent className="p-0">
                                <Skeleton className="h-3 w-2/3 mb-2" />
                                <Skeleton className="h-7 w-1/2" />
                            </CardContent>
                        </Card>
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
                                <Card key={title} className="p-4">
                                    <CardContent className="p-0">
                                        <p className="text-xs font-medium uppercase tracking-wider mb-1 text-muted-foreground">
                                            {title}
                                        </p>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-lg font-semibold truncate">
                                                {value}
                                            </span>
                                            <span style={{ color }} className="shrink-0">
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                                                </svg>
                                            </span>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </>
                    )}
            </div>

            {/* Filters */}
            <Card className="sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <CardContent className="p-4">
                    <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
                        {/* Search */}
                        <div className="flex-1 relative min-w-0">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
                            <Input
                                type="text"
                                placeholder="Search by order number, customer name, email..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="pl-9 w-full"
                            />
                        </div>
                        
                        {/* Order Status Filter */}
                        <Select
                            value={statusFilter ?? "all"}
                            onValueChange={(value) => {
                                setStatusFilter(value === "all" ? undefined : (value as OrderStatus));
                                setPage(1);
                            }}
                        >
                            <SelectTrigger className="w-full lg:w-[160px]">
                                <SelectValue placeholder="All statuses" />
                            </SelectTrigger>
                            <SelectContent>
                                {STATUS_OPTIONS.filter(opt => 
                                    opt.value === "all" || stats.availableStatuses.includes(opt.value)
                                ).map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        
                        {/* Date Range */}
                        <div className="flex-1 lg:flex-initial min-w-[280px]">
                            <DateRangePicker
                                dateRange={dateRange}
                                onDateRangeChange={(range) => {
                                    setDateRange(range);
                                    setPage(1);
                                }}
                                placeholder="Select date range"
                                maxDate={maxDate}
                                className="w-full"
                            />
                        </div>
                        
                        {/* Clear Filters - Always visible but disabled when no filters */}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleClearFilters}
                            disabled={!hasActiveFilters}
                            className="w-full lg:w-auto"
                        >
                            <X className="w-4 h-4 mr-1" />
                            Clear
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* List */}
            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <Card key={i} className="p-5 border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
                            <CardContent className="p-0">
                                <div className="flex items-center gap-4">
                                    <Skeleton className="h-5 w-28" style={{ background: "var(--admin-border-light)" }} />
                                    <Skeleton className="h-4 flex-1 max-w-[200px]" style={{ background: "var(--admin-border-light)" }} />
                                    <Skeleton className="h-4 w-20" style={{ background: "var(--admin-border-light)" }} />
                                    <Skeleton className="h-6 w-16 ml-auto" style={{ background: "var(--admin-border-light)" }} />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : orders.length === 0 ? (
                <Card className="p-12 text-center border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
                    <CardContent>
                        <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: "var(--admin-bg)" }}>
                            <svg className="w-7 h-7 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                        </div>
                        <h3 className="font-semibold mb-1">
                            No orders yet
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            {hasActiveFilters ? "Try adjusting your filters" : "Orders will appear here when customers place them."}
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* Desktop table */}
                    <Card className="hidden md:block overflow-hidden">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead 
                                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                                        onClick={() => {
                                            if (sortBy === "order_number") {
                                                setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                                            } else {
                                                setSortBy("order_number");
                                                setSortOrder("desc");
                                            }
                                            setPage(1);
                                        }}
                                    >
                                        <div className="flex items-center gap-1">
                                            Order
                                            {sortBy === "order_number" && (
                                                <span className="text-[10px] opacity-70">
                                                    {sortOrder === "asc" ? "↑" : "↓"}
                                                </span>
                                            )}
                                        </div>
                                    </TableHead>
                                    <TableHead>Customer</TableHead>
                                    <TableHead 
                                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                                        onClick={() => {
                                            if (sortBy === "created_at") {
                                                setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                                            } else {
                                                setSortBy("created_at");
                                                setSortOrder("desc");
                                            }
                                            setPage(1);
                                        }}
                                    >
                                        <div className="flex items-center gap-1">
                                            Date
                                            {sortBy === "created_at" && (
                                                <span className="text-[10px] opacity-70">
                                                    {sortOrder === "asc" ? "↑" : "↓"}
                                                </span>
                                            )}
                                        </div>
                                    </TableHead>
                                    <TableHead>Items</TableHead>
                                    <TableHead 
                                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                                        onClick={() => {
                                            if (sortBy === "total_amount") {
                                                setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                                            } else {
                                                setSortBy("total_amount");
                                                setSortOrder("desc");
                                            }
                                            setPage(1);
                                        }}
                                    >
                                        <div className="flex items-center gap-1">
                                            Amount
                                            {sortBy === "total_amount" && (
                                                <span className="text-[10px] opacity-70">
                                                    {sortOrder === "asc" ? "↑" : "↓"}
                                                </span>
                                            )}
                                        </div>
                                    </TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Payment</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                    <TableHead className="text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <span>Invoice</span>
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <button
                                                            type="button"
                                                            className="inline-flex items-center justify-center rounded-full p-0.5 hover:bg-muted transition-colors"
                                                            style={{ color: "var(--admin-text-muted)" }}
                                                        >
                                                            <Info className="w-3.5 h-3.5" />
                                                        </button>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="top" className="max-w-xs">
                                                        <p className="text-xs">
                                                            Invoice can be downloaded only after payment is completed. 
                                                            The invoice includes order details, items, tax breakdown, and payment information.
                                                        </p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </div>
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {orders.map((order) => (
                                    <TableRow key={order.id}>
                                        <TableCell>
                                            <Link
                                                href={`/dashboard/orders/${order.id}`}
                                                className="font-medium text-sm hover:underline"
                                                style={{ color: "var(--admin-secondary)" }}
                                            >
                                                #{order.order_number}
                                            </Link>
                                            {order.applied_coupon_id && (
                                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-100 text-indigo-700 ml-2 shrink-0">
                                                    Coupon
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="min-w-0 max-w-[180px]">
                                                <p className="text-sm font-medium truncate">
                                                    {order.customer?.full_name || "—"}
                                                </p>
                                                <p className="text-xs truncate text-muted-foreground">
                                                    {order.customer?.email}
                                                </p>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {formatDate(order.created_at)}
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {order.items_count ?? order.order_items?.length ?? 0}
                                        </TableCell>
                                        <TableCell className="text-sm font-medium">
                                            {formatCurrency(order.total_amount)}
                                        </TableCell>
                                        <TableCell>
                                            <OrderStatusBadge status={order.status} size="sm" />
                                        </TableCell>
                                        <TableCell>
                                            {order.payments?.[0] ? (
                                                <PaymentStatusBadge status={order.payments[0].status} size="sm" />
                                            ) : (
                                                <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>—</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="link" size="sm" asChild>
                                                <Link href={`/dashboard/orders/${order.id}`}>
                                                    View
                                                </Link>
                                            </Button>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <span>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => handleDownloadInvoice(order.id, order.order_number)}
                                                                disabled={!isInvoiceReady(order) || downloadingInvoiceId === order.id}
                                                                className="gap-1"
                                                            >
                                                                {downloadingInvoiceId === order.id ? (
                                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                                ) : (
                                                                    <Download className="w-4 h-4" />
                                                                )}
                                                                <span className="hidden sm:inline">
                                                                    {downloadingInvoiceId === order.id ? "Downloading..." : "Download"}
                                                                </span>
                                                            </Button>
                                                        </span>
                                                    </TooltipTrigger>
                                                    {!isInvoiceReady(order) && (
                                                        <TooltipContent side="left">
                                                            <p className="text-xs">
                                                                Invoice will be available after payment is completed
                                                            </p>
                                                        </TooltipContent>
                                                    )}
                                                </Tooltip>
                                            </TooltipProvider>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>

                    {/* Mobile cards */}
                    <div className="md:hidden space-y-3">
                        {orders.map((order) => (
                            <Card key={order.id} className="p-4 transition-shadow hover:shadow-md">
                                <CardContent className="p-0">
                                    <Link href={`/dashboard/orders/${order.id}`} className="block">
                                        <div className="flex items-start justify-between gap-3 mb-3">
                                            <div className="flex items-center gap-2 overflow-hidden">
                                                <span className="font-semibold truncate" style={{ color: "var(--admin-secondary)" }}>
                                                    #{order.order_number}
                                                </span>
                                                {order.applied_coupon_id && (
                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-100 text-indigo-700 shrink-0">
                                                        Coupon
                                                    </span>
                                                )}
                                            </div>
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
                                    <div className="flex items-center gap-2 mt-3 pt-3" style={{ borderTop: "1px solid var(--admin-border)" }}>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="flex-1"
                                            asChild
                                        >
                                            <Link href={`/dashboard/orders/${order.id}`}>
                                                View Details
                                            </Link>
                                        </Button>
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <span>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDownloadInvoice(order.id, order.order_number);
                                                            }}
                                                            disabled={!isInvoiceReady(order) || downloadingInvoiceId === order.id}
                                                            className="gap-1 px-3"
                                                        >
                                                            {downloadingInvoiceId === order.id ? (
                                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                            ) : (
                                                                <Download className="w-3.5 h-3.5" />
                                                            )}
                                                            <span>{downloadingInvoiceId === order.id ? "..." : "Invoice"}</span>
                                                        </Button>
                                                    </span>
                                                </TooltipTrigger>
                                                {!isInvoiceReady(order) && (
                                                    <TooltipContent side="top">
                                                        <p className="text-xs">
                                                            Invoice will be available after payment is completed
                                                        </p>
                                                    </TooltipContent>
                                                )}
                                            </Tooltip>
                                        </TooltipProvider>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1" style={{ color: "var(--admin-text-muted)" }}>
                            <p className="text-sm">
                                Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                            </p>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page <= 1}
                                    className="border"
                                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                >
                                    Previous
                                </Button>
                                <span
                                    className="px-3 py-2 rounded-lg text-sm font-medium"
                                    style={{ background: "var(--admin-secondary)", color: "#fff" }}
                                >
                                    {pagination.page}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                                    disabled={page >= pagination.totalPages}
                                    className="border"
                                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
        </TooltipProvider>
    );
}
