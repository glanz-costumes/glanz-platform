"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";

interface OrderItem {
    id: string;
    product_name: string;
    variant_name?: string | null;
    product_image_url?: string | null;
    quantity: number;
    total_price: number;
}

interface Payment {
    id: string;
    status: string;
    gateway: string;
    amount: number;
}

interface Order {
    id: string;
    order_number: string;
    status: string;
    total_amount: number;
    created_at: string;
    order_items: OrderItem[];
    payments: Payment[];
}

function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
        pending: "bg-yellow-100 text-yellow-800",
        confirmed: "bg-blue-100 text-blue-800",
        processing: "bg-purple-100 text-purple-800",
        shipped: "bg-indigo-100 text-indigo-800",
        delivered: "bg-green-100 text-green-800",
        cancelled: "bg-red-100 text-red-800",
        returned: "bg-orange-100 text-orange-800",
        refunded: "bg-gray-100 text-gray-800",
    };
    return colors[status.toLowerCase()] || "bg-gray-100 text-gray-800";
}

function formatStatus(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function OrdersPage() {
    const { user, isLoading: authLoading } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<string>("");

    useEffect(() => {
        if (authLoading) return;

        if (!user) {
            return;
        }

        const fetchOrders = async () => {
            try {
                setLoading(true);
                const url = statusFilter ? `/api/orders?status=${statusFilter}` : "/api/orders";
                const response = await fetch(url);

                if (!response.ok) {
                    throw new Error("Failed to fetch orders");
                }

                const data = await response.json();
                setOrders(data.orders || []);
            } catch (err: unknown) {
                console.error("Error fetching orders:", err);
                const message = err instanceof Error ? err.message : "Failed to load orders";
                setError(message);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [user, authLoading, statusFilter]);

    if (authLoading || loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading orders...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Please sign in</h1>
                    <p className="text-gray-500 mb-8">You need to be signed in to view your orders</p>
                    <Link
                        href="/login"
                        className="px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 transition-colors"
                    >
                        Sign In
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 min-h-screen pb-12">
            <div className="container mx-auto px-6 py-8">
                <div className="mb-8">
                    <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold text-gray-900 mb-2">
                        My Orders
                    </h1>
                    <p className="text-gray-600">View and track all your orders</p>
                </div>

                {/* Filter */}
                <div className="mb-6">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    >
                        <option value="">All Orders</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-red-800">{error}</p>
                    </div>
                )}

                {orders.length === 0 ? (
                    <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                                />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No orders found</h3>
                        <p className="text-gray-500 mb-8">You haven&apos;t placed any orders yet.</p>
                        <Link
                            href="/products"
                            className="inline-block px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 transition-colors"
                        >
                            Start Shopping
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {orders.map((order) => {
                            const payment = order.payments?.[0];
                            const firstItem = order.order_items?.[0];

                            return (
                                <Link
                                    key={order.id}
                                    href={`/orders/${order.id}/confirmation`}
                                    className="block bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
                                >
                                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                        {/* Order Info */}
                                        <div className="flex-1">
                                            <div className="flex items-center gap-4 mb-3">
                                                <h3 className="text-lg font-bold text-gray-900">
                                                    Order #{order.order_number}
                                                </h3>
                                                <span
                                                    className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                                                        order.status,
                                                    )}`}
                                                >
                                                    {formatStatus(order.status)}
                                                </span>
                                            </div>

                                            <div className="flex items-start gap-4">
                                                {firstItem?.product_image_url && (
                                                    <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                                                        <Image
                                                            src={firstItem.product_image_url}
                                                            alt={firstItem.product_name}
                                                            fill
                                                            className="object-cover"
                                                        />
                                                    </div>
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-gray-900 mb-1">
                                                        {firstItem?.product_name || "Order Items"}
                                                    </p>
                                                    {order.order_items && order.order_items.length > 1 && (
                                                        <p className="text-sm text-gray-500">
                                                            +{order.order_items.length - 1} more item
                                                            {order.order_items.length - 1 > 1 ? "s" : ""}
                                                        </p>
                                                    )}
                                                    <p className="text-sm text-gray-500 mt-2">
                                                        Placed on{" "}
                                                        {new Date(order.created_at).toLocaleDateString("en-IN", {
                                                            day: "numeric",
                                                            month: "long",
                                                            year: "numeric",
                                                        })}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Order Total & Payment */}
                                        <div className="text-right">
                                            <p className="text-lg font-bold text-gray-900 mb-2">
                                                ₹{order.total_amount.toLocaleString()}
                                            </p>
                                            {payment && (
                                                <p className="text-sm text-gray-500 capitalize">
                                                    {payment.gateway.replace(/_/g, " ")} •{" "}
                                                    {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
