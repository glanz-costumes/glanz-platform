/**
 * Order Detail Page
 * View and manage a single order
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useOrderQuery, useUpdateOrderMutation } from "@/lib/hooks/use-orders-query";
import { OrderStatusBadge, PaymentStatusBadge, OrderItemsList, OrderTimeline, UpdateOrderStatusForm } from "@/components/orders";
import { useVendorStore } from "@/stores/use-vendor-store";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { generateInvoicePDF } from "@/lib/generate-invoice";
import type { OrderUpdateInput } from "@/domain/orders";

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
function formatDate(dateString: string | null): string {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

// Format address
function formatAddress(address: {
    address_line1: string;
    address_line2?: string | null;
    landmark?: string | null;
    city: string;
    state: string;
    pincode: string;
    country: string;
}): string {
    const parts = [
        address.address_line1,
        address.address_line2,
        address.landmark,
        `${address.city}, ${address.state} - ${address.pincode}`,
        address.country,
    ].filter(Boolean);
    return parts.join(", ");
}

// Card component
function Card({
    title,
    children,
    className = "",
}: {
    title: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={`rounded-xl border overflow-hidden ${className}`} style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
            <div className="px-4 sm:px-5 py-3 border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                <h3 className="font-semibold" style={{ color: "var(--admin-text)" }}>{title}</h3>
            </div>
            <div className="p-4 sm:p-5">{children}</div>
        </div>
    );
}

// Loading skeleton
function OrderDetailSkeleton() {
    return (
        <div className="animate-pulse space-y-6">
            <div className="flex items-center gap-4">
                <div className="h-8 w-32 rounded" style={{ background: "var(--admin-border-light)" }} />
                <div className="h-6 w-24 rounded-full" style={{ background: "var(--admin-border-light)" }} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div className="h-48 rounded-xl" style={{ background: "var(--admin-border-light)" }} />
                    <div className="h-64 rounded-xl" style={{ background: "var(--admin-border-light)" }} />
                </div>
                <div className="space-y-6">
                    <div className="h-48 rounded-xl" style={{ background: "var(--admin-border-light)" }} />
                    <div className="h-64 rounded-xl" style={{ background: "var(--admin-border-light)" }} />
                </div>
            </div>
        </div>
    );
}

// Error state
function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <div className="rounded-xl border p-12 text-center" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                </svg>
            </div>
            <h3 className="text-lg font-semibold mb-1" style={{ color: "var(--admin-text)" }}>Failed to load order</h3>
            <p className="mb-4" style={{ color: "var(--admin-text-muted)" }}>{message}</p>
            <button
                onClick={onRetry}
                className="px-4 py-2 text-white font-medium rounded-lg hover:opacity-90"
                style={{ background: "var(--admin-secondary)" }}
            >
                Try Again
            </button>
        </div>
    );
}

export default function OrderDetailPage() {
    const params = useParams();
    const router = useRouter();
    const orderId = params.id as string;

    const { data: order, isLoading: loading, error } = useOrderQuery(orderId);
    const updateOrderMutation = useUpdateOrderMutation();
    const [isGeneratingInvoice, setIsGeneratingInvoice] = React.useState(false);
    const vendor = useVendorStore((state) => state.vendor);
    const { vendorId, loading: vendorIdLoading, fetchVendorId } = useVendorIdStore();

    // Ensure vendor ID is fetched on refresh (global hook handle this too, but we keep it here for safety)
    React.useEffect(() => {
        if (!vendorId && !vendorIdLoading) {
            fetchVendorId();
        }
    }, [vendorId, vendorIdLoading, fetchVendorId]);

    const payment = React.useMemo(() => {
        if (!order?.payments || order.payments.length === 0) return null;
        const onlinePayment = order.payments.find(p => 
            p.status === 'completed' && p.gateway !== 'cash_on_delivery'
        );
        if (onlinePayment) return onlinePayment;
        const completedPayment = order.payments.find(p => p.status === 'completed');
        if (completedPayment) return completedPayment;
        return order.payments[0];
    }, [order?.payments]);

    // Generate and download invoice on-demand (frontend jsPDF)
    const generateInvoice = async () => {
        if (!order) return;
        try {
            setIsGeneratingInvoice(true);
            const blob = await generateInvoicePDF({
                id: order.id,
                order_number: order.order_number,
                created_at: order.created_at,
                total_amount: order.total_amount,
                subtotal: order.subtotal,
                tax_amount: order.tax_amount,
                shipping_amount: order.shipping_amount,
                discount_amount: order.discount_amount,
                coupon_code: order.coupon?.code,
                coupon_name: order.coupon?.name,
                tracking_number: order.tracking_number,
                awb_id: order.awb_id,
                estimated_delivery_date: order.estimated_delivery_date,
                shipped_at: order.shipped_at,
                payment_method: payment?.gateway,
                payment_transaction_id: payment?.transaction_id,
                payment_date: payment?.paid_at,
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

            const pdfUrl = URL.createObjectURL(blob);

            // Trigger download
            const link = document.createElement("a");
            link.href = pdfUrl;
            link.download = `Invoice-${order.order_number || "draft"}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Open in new tab
            setTimeout(() => {
                window.open(pdfUrl, "_blank");
            }, 100);

            toast.success("Invoice downloaded!");
        } catch (err) {
            console.error("Invoice generation error:", err);
            toast.error("Failed to generate invoice");
        } finally {
            setIsGeneratingInvoice(false);
        }
    };

    // Handle order update
    const handleUpdate = async (updates: OrderUpdateInput) => {
        try {
            await updateOrderMutation.mutateAsync({ id: orderId, updates });
            // React Query will automatically invalidate and refetch the list
            // Dispatch event as fallback for immediate UI updates
            if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("order-status-updated", { 
                    detail: { orderId } 
                }));
            }
        } catch (err) {
            // Error is handled by the mutation
            throw err;
        }
    };

    // Handle retry
    const handleRetry = () => {
        // React Query will automatically retry on refetch
        if (orderId) {
            // Force refetch
            window.location.reload();
        }
    };

    if ((loading || vendorIdLoading) && !order) {
        return <OrderDetailSkeleton />;
    }

    if (error && !order) {
        const errorMessage = error instanceof Error ? error.message : "Failed to load order";
        return <ErrorState message={errorMessage} onRetry={handleRetry} />;
    }

    if (!order) {
        return (
            <div className="rounded-xl border p-12 text-center" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                <h3 className="text-lg font-semibold mb-1" style={{ color: "var(--admin-text)" }}>Order not found</h3>
                <p className="mb-4" style={{ color: "var(--admin-text-muted)" }}>The order you&apos;re looking for doesn&apos;t exist.</p>
                <Link
                    href="/dashboard/orders"
                    className="px-4 py-2 text-white font-medium rounded-lg hover:opacity-90"
                    style={{ background: "var(--admin-secondary)" }}
                >
                    Back to Orders
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="rounded-xl border p-5 md:p-6" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.push("/dashboard/orders")}
                            className="p-2 rounded-lg transition-colors"
                            style={{ color: "var(--admin-text-muted)" }}
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 19l-7-7 7-7"
                            />
                            </svg>
                        </button>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                                Order #{order.order_number}
                            </h1>
                            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Placed on {formatDate(order.created_at)}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: "rgba(59,130,246,.12)", color: "var(--admin-info)" }}>
                            {formatCurrency(order.total_amount)}
                        </span>
                        {["placed", "confirmed", "processing", "shipped", "delivered"].includes(order.status) && (
                            <button
                                onClick={generateInvoice}
                                disabled={isGeneratingInvoice}
                                className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium transition-all disabled:opacity-50"
                                style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                            >
                                {isGeneratingInvoice ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" style={{ color: "var(--admin-secondary)" }} />
                                        <span>Preparing Invoice...</span>
                                    </>
                                ) : (
                                    <>
                                        <Download className="w-4 h-4" style={{ color: "var(--admin-text-muted)" }} />
                                        <span>Download Invoice</span>
                                    </>
                                )}
                            </button>
                        )}
                        <OrderStatusBadge status={order.status} size="lg" />
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Order Details */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Order Info */}
                    <Card title="Order Information">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-500">Order Date</p>
                                <p className="font-medium text-gray-900">{formatDate(order.created_at)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Order Number</p>
                                <p className="font-medium text-gray-900">#{order.order_number}</p>
                            </div>
                        </div>
                    </Card>

                    {/* Customer Info */}
                    <Card title="Customer Details">
                        {order.customer ? (
                            <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                                        {order.customer.avatar_url ? (
                                            <img
                                                src={order.customer.avatar_url}
                                                alt={order.customer.full_name || ""}
                                                className="w-10 h-10 rounded-full object-cover"
                                            />
                                        ) : (
                                            <svg
                                                className="w-5 h-5 text-gray-400"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                                />
                                            </svg>
                                        )}
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900">
                                            {order.customer.full_name || "—"}
                                        </p>
                                        <p className="text-sm text-gray-500">{order.customer.email}</p>
                                    </div>
                                </div>
                                {order.customer.phone && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <svg
                                            className="w-4 h-4 text-gray-400"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                                            />
                                        </svg>
                                        <span className="text-gray-600">{order.customer.phone}</span>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-gray-500">Customer information not available</p>
                        )}
                    </Card>

                    {/* Shipping Address */}
                    {order.shipping_address && (
                        <Card title="Shipping Address">
                            <div className="space-y-2">
                                <p className="font-medium text-gray-900">{order.shipping_address.full_name}</p>
                                <p className="text-gray-600">{formatAddress(order.shipping_address)}</p>
                                <div className="flex items-center gap-2 text-sm">
                                    <svg
                                        className="w-4 h-4 text-gray-400"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                                        />
                                    </svg>
                                    <span className="text-gray-600">{order.shipping_address.phone}</span>
                                </div>
                            </div>
                        </Card>
                    )}

                    {/* Payment Info */}
                    <Card title="Payment Information">
                        {payment ? (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500">Status</span>
                                    <PaymentStatusBadge status={payment.status} />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500">Gateway</span>
                                    <span className="font-medium text-gray-900 capitalize">
                                        {payment.gateway.replace(/_/g, " ")}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500">Amount</span>
                                    <span className="font-medium text-gray-900">
                                        {formatCurrency(payment.amount)}
                                    </span>
                                </div>
                                {payment.transaction_id && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-gray-500">Transaction ID</span>
                                        <span className="font-mono text-sm text-gray-600">
                                            {payment.transaction_id}
                                        </span>
                                    </div>
                                )}
                                {payment.paid_at && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-gray-500">Paid At</span>
                                        <span className="text-gray-600">
                                            {formatDate(payment.paid_at)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-gray-500">No payment information available</p>
                        )}
                    </Card>

                    {/* Order Items */}
                    <Card title="Order Items">
                        <OrderItemsList
                            items={order.order_items || []}
                            subtotal={order.subtotal}
                            taxAmount={order.tax_amount}
                            shippingAmount={order.shipping_amount}
                            discountAmount={order.discount_amount}
                            commissionAmount={order.commission_amount}
                            totalAmount={order.total_amount}
                            coupon={order.coupon}
                        />
                    </Card>

                    {/* Customer Notes */}
                    {order.customer_notes && (
                        <Card title="Customer Notes">
                            <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                                <p className="text-gray-700">{order.customer_notes}</p>
                            </div>
                        </Card>
                    )}
                </div>

                {/* Right Column - Actions */}
                <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
                    {/* Order Timeline */}
                    <Card title="Order Timeline">
                        <OrderTimeline order={order} />
                    </Card>

                    {/* Update Status Form */}
                    <Card title="Update Order">
                        <UpdateOrderStatusForm
                            order={order}
                            onUpdate={handleUpdate}
                            isLoading={loading || updateOrderMutation.isPending}
                        />
                    </Card>

                    {/* Tracking Info (if shipped) */}
                    {(order.tracking_number || order.awb_id) && (
                        <Card title="Tracking Information">
                            <div className="space-y-3">
                                {order.tracking_number && (
                                    <div>
                                        <p className="text-sm text-gray-500">Tracking Number</p>
                                        <div className="flex items-center gap-2">
                                            <p className="font-mono text-gray-900">{order.tracking_number}</p>
                                            <button
                                                onClick={() => navigator.clipboard.writeText(order.tracking_number!)}
                                                className="p-1 hover:bg-gray-100 rounded"
                                                title="Copy"
                                            >
                                                <svg
                                                    className="w-4 h-4 text-gray-400"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                                    />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                )}
                                {order.awb_id && (
                                    <div>
                                        <p className="text-sm text-gray-500">AWB ID</p>
                                        <div className="flex items-center gap-2">
                                            <p className="font-mono text-gray-900">{order.awb_id}</p>
                                            <button
                                                onClick={() => navigator.clipboard.writeText(order.awb_id!)}
                                                className="p-1 hover:bg-gray-100 rounded"
                                                title="Copy"
                                            >
                                                <svg
                                                    className="w-4 h-4 text-gray-400"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                                    />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                )}
                                {order.tracking_url && (
                                    <a
                                        href={order.tracking_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium"
                                    >
                                        Track Shipment
                                        <svg
                                            className="w-4 h-4"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                                            />
                                        </svg>
                                    </a>
                                )}
                                {order.estimated_delivery_date && (
                                    <div>
                                        <p className="text-sm text-gray-500">Estimated Delivery</p>
                                        <p className="text-gray-900">
                                            {formatDate(order.estimated_delivery_date)}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
