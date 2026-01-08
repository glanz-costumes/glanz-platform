"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

interface OrderItem {
    id: string;
    product_name: string;
    variant_name?: string | null;
    product_image_url?: string | null;
    unit_price: number;
    quantity: number;
    total_price: number;
}

interface Payment {
    id: string;
    status: string;
    gateway: string;
    amount: number;
    transaction_id?: string | null;
}

interface Order {
    id: string;
    order_number: string;
    status: string;
    total_amount: number;
    subtotal: number;
    tax_amount: number;
    shipping_amount: number;
    discount_amount: number;
    shipping_address: {
        full_name?: string;
        phone?: string;
        address_line1?: string;
        address_line2?: string;
        city?: string;
        state?: string;
        pincode?: string;
        country?: string;
    } | null;
    created_at: string;
    order_items: OrderItem[];
    payments: Payment[];
}

export default function OrderConfirmationPage() {
    const params = useParams();
    const orderId = params.id as string;

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchOrder = async () => {
            try {
                setLoading(true);
                const response = await fetch(`/api/orders/${orderId}`);

                if (!response.ok) {
                    throw new Error("Order not found");
                }

                const data = await response.json();
                setOrder(data.order);
            } catch (err: unknown) {
                const error = err as { message?: string };
                console.error("Error fetching order:", err);
                setError(error.message || "Failed to load order");
            } finally {
                setLoading(false);
            }
        };

        if (orderId) {
            fetchOrder();
        }
    }, [orderId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading order details...</p>
                </div>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
                <div className="text-center">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Order Not Found</h1>
                    <p className="text-gray-500 mb-8">{error || "The order you're looking for doesn't exist."}</p>
                    <Link
                        href="/account"
                        className="px-6 py-3 bg-[var(--primary)] text-white font-semibold rounded-lg hover:bg-[var(--primary)]/90 transition-colors"
                    >
                        Go to My Account
                    </Link>
                </div>
            </div>
        );
    }

    const payment = order.payments?.[0];

    return (
        <div className="bg-gray-50 min-h-screen pb-12">
            <div className="container mx-auto px-6 py-8 max-w-4xl">
                {/* Success Header */}
                <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-10 h-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Order Confirmed!</h1>
                    <p className="text-gray-600">
                        Thank you for your order. We&apos;ve received your order and will begin processing it right away.
                    </p>
                </div>

                {/* Order Details Card */}
                <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm mb-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 pb-6 border-b border-gray-200">
                        <div>
                            <p className="text-sm text-gray-500 mb-1">Order Number</p>
                            <p className="text-xl font-bold text-gray-900">#{order.order_number}</p>
                        </div>
                        <div className="mt-4 md:mt-0 text-right">
                            <p className="text-sm text-gray-500 mb-1">Order Date</p>
                            <p className="text-lg font-medium text-gray-900">
                                {new Date(order.created_at).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                })}
                            </p>
                        </div>
                    </div>

                    {/* Order Items */}
                    <div className="mb-6">
                        <h2 className="text-lg font-bold text-gray-900 mb-4">Order Items</h2>
                        <div className="space-y-4">
                            {order.order_items.map((item) => (
                                <div key={item.id} className="flex gap-4 pb-4 border-b border-gray-100 last:border-0">
                                    <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                                        {item.product_image_url ? (
                                            <Image
                                                src={item.product_image_url}
                                                alt={item.product_name}
                                                fill
                                                className="object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                    />
                                                </svg>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-gray-900">{item.product_name}</p>
                                        {item.variant_name && <p className="text-sm text-gray-500">{item.variant_name}</p>}
                                        <p className="text-sm text-gray-600 mt-1">Quantity: {item.quantity}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-semibold text-gray-900">₹{item.total_price.toLocaleString()}</p>
                                        <p className="text-sm text-gray-500">₹{item.unit_price.toLocaleString()} each</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="bg-gray-50 rounded-xl p-6">
                        <h3 className="font-bold text-gray-900 mb-4">Order Summary</h3>
                        <div className="space-y-2">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span className="font-medium text-gray-900">₹{order.subtotal.toLocaleString()}</span>
                            </div>
                            {order.shipping_amount > 0 && (
                                <div className="flex justify-between text-gray-600">
                                    <span>Shipping</span>
                                    <span className="font-medium text-gray-900">₹{order.shipping_amount.toLocaleString()}</span>
                                </div>
                            )}
                            {order.shipping_amount === 0 && (
                                <div className="flex justify-between text-gray-600">
                                    <span>Shipping</span>
                                    <span className="text-green-600 font-medium">Free</span>
                                </div>
                            )}
                            {order.tax_amount > 0 && (
                                <div className="flex justify-between text-gray-600">
                                    <span>Tax (GST)</span>
                                    <span className="font-medium text-gray-900">₹{order.tax_amount.toFixed(2)}</span>
                                </div>
                            )}
                            {order.discount_amount > 0 && (
                                <div className="flex justify-between text-green-600">
                                    <span>Discount</span>
                                    <span className="font-medium">-₹{order.discount_amount.toLocaleString()}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                                <span className="font-bold text-lg text-gray-900">Total</span>
                                <span className="font-bold text-xl text-[var(--primary)]">
                                    ₹{order.total_amount.toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Shipping Address */}
                {order.shipping_address && (
                    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm mb-6">
                        <h2 className="text-lg font-bold text-gray-900 mb-4">Shipping Address</h2>
                        <div className="text-gray-600">
                            <p className="font-medium text-gray-900 mb-1">{order.shipping_address.full_name}</p>
                            <p>{order.shipping_address.address_line1}</p>
                            {order.shipping_address.address_line2 && <p>{order.shipping_address.address_line2}</p>}
                            <p>
                                {order.shipping_address.city}, {order.shipping_address.state} -{" "}
                                {order.shipping_address.pincode}
                            </p>
                            <p className="mt-2">Phone: {order.shipping_address.phone}</p>
                        </div>
                    </div>
                )}

                {/* Payment Info */}
                {payment && (
                    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm mb-6">
                        <h2 className="text-lg font-bold text-gray-900 mb-4">Payment Information</h2>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-gray-600">Payment Method</span>
                                <span className="font-medium text-gray-900 capitalize">
                                    {payment.gateway.replace(/_/g, " ")}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Payment Status</span>
                                <span
                                    className={`font-medium ${
                                        payment.status === "completed"
                                            ? "text-green-600"
                                            : payment.status === "pending"
                                              ? "text-yellow-600"
                                              : "text-red-600"
                                    }`}
                                >
                                    {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                                </span>
                            </div>
                            {payment.transaction_id && (
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Transaction ID</span>
                                    <span className="font-mono text-sm text-gray-900">{payment.transaction_id}</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-4">
                    <Link
                        href="/account/orders"
                        className="flex-1 px-6 py-3 bg-white border-2 border-gray-300 text-gray-900 font-semibold rounded-lg hover:bg-gray-50 transition-colors text-center"
                    >
                        View All Orders
                    </Link>
                    <Link
                        href="/products"
                        className="flex-1 px-6 py-3 bg-[var(--primary)] text-white font-semibold rounded-lg hover:bg-[var(--primary)]/90 transition-colors text-center"
                    >
                        Continue Shopping
                    </Link>
                </div>
            </div>
        </div>
    );
}

