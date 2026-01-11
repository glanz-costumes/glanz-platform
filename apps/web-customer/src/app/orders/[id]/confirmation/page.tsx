"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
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
    const router = useRouter();
    const orderId = params.id as string;

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [countdown, setCountdown] = useState(5);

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

    // Countdown and redirect effect
    useEffect(() => {
        if (!order || loading) return;

        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    router.push(`/orders/${orderId}`);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [order, loading, router]);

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
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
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

    // Calculate estimated delivery (7 days from order)

    return (
        <div className="bg-gray-50 min-h-screen pb-12">
            <div className="container mx-auto px-4 py-8 max-w-3xl">
                {/* Success Header */}
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-[var(--primary)] rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-[#1e1b4b] mb-2">Order Placed!</h1>
                    <p className="text-gray-500">
                        Thank you for your order. We&apos;ve received your order and will begin processing it right away.
                    </p>
                    <p className="text-sm text-gray-400 mt-2">
                        Redirecting to orders in <span className="font-bold text-[#312e81]">{countdown}</span> seconds...
                    </p>
                </div>

                {/* Main Content Card */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-6">
                    {/* Order Info Header */}
                    <div className="flex flex-col sm:flex-row justify-between p-6 border-b border-gray-100 bg-white">
                        <div className="mb-4 sm:mb-0">
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Order Number</p>
                            <p className="text-lg font-bold text-[#312e81]">#{order.order_number}</p>
                        </div>
                        <div className="text-left sm:text-right">
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Order Date</p>
                            <p className="text-gray-900 font-medium">
                                {new Date(order.created_at).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                })}
                            </p>
                        </div>
                    </div>

                    <div className="p-6">
                        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Order Items</h2>
                        <div className="space-y-6 mb-8">
                            {order.order_items.map((item) => (
                                <div key={item.id} className="flex gap-4">
                                    <div className="relative w-20 h-24 rounded-md overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                                        {item.product_image_url ? (
                                            <Image
                                                src={item.product_image_url}
                                                alt={item.product_name}
                                                fill
                                                className="object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                <svg
                                                    className="w-8 h-8"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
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
                                    <div className="flex-1 flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-sm sm:text-base">
                                                {item.product_name}
                                            </h3>
                                            {item.variant_name && (
                                                <p className="text-sm text-gray-500 mt-0.5">Size: {item.variant_name}</p>
                                            )}
                                            <p className="text-sm text-gray-500 mt-0.5">Quantity: {item.quantity}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-gray-900">₹{item.total_price.toLocaleString()}</p>
                                            <p className="text-xs text-gray-400 mt-0.5">
                                                ₹{item.unit_price.toLocaleString()} each
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Summary Section inside the card */}
                        <div className="bg-gray-50 rounded-lg p-6">
                            <h3 className="text-sm font-bold text-gray-900 mb-4">Order Summary</h3>
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between text-gray-600">
                                    <span>Subtotal</span>
                                    <span className="font-medium text-gray-900">₹{order.subtotal.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-gray-600">
                                    <span>Shipping</span>
                                    {order.shipping_amount > 0 ? (
                                        <span className="font-medium text-gray-900">
                                            ₹{order.shipping_amount.toLocaleString()}
                                        </span>
                                    ) : (
                                        <span className="text-green-600 font-medium">Free</span>
                                    )}
                                </div>
                                {order.tax_amount > 0 && (
                                    <div className="flex justify-between text-gray-600">
                                        <span>Tax (GST)</span>
                                        <span className="font-medium text-gray-900">
                                            ₹
                                            {order.tax_amount.toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            })}
                                        </span>
                                    </div>
                                )}
                                {order.discount_amount > 0 && (
                                    <div className="flex justify-between text-green-600">
                                        <span>Discount</span>
                                        <span className="font-medium">-₹{order.discount_amount.toLocaleString()}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center pt-3 border-t border-gray-200 mt-3">
                                    <span className="font-bold text-base text-gray-900">Total</span>
                                    <span className="font-bold text-xl text-[#312e81]">
                                        ₹{order.total_amount.toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    {/* Shipping Address */}
                    <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm h-full">
                        <div className="flex items-center gap-2 mb-4">
                            <svg className="w-5 h-5 text-[#312e81]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                                />
                            </svg>
                            <h2 className="font-bold text-gray-900">Shipping Address</h2>
                        </div>
                        {order.shipping_address && (
                            <div className="text-sm text-gray-600 space-y-1">
                                <p className="font-bold text-gray-900 uppercase text-xs mb-2">
                                    {order.shipping_address.full_name}
                                </p>
                                <p>{order.shipping_address.address_line1}</p>
                                {order.shipping_address.address_line2 && <p>{order.shipping_address.address_line2}</p>}
                                <p>
                                    {order.shipping_address.city}, {order.shipping_address.state} -{" "}
                                    {order.shipping_address.pincode}
                                </p>
                                <p className="mt-2 flex items-center gap-2">
                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                                        />
                                    </svg>
                                    {order.shipping_address.phone}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Payment Information */}
                    <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm h-full">
                        <div className="flex items-center gap-2 mb-4">
                            <svg className="w-5 h-5 text-[#312e81]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                                />
                            </svg>
                            <h2 className="font-bold text-gray-900">Payment Information</h2>
                        </div>
                        <div className="space-y-4 text-sm">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-500">Method</span>
                                <span className="font-medium text-gray-900 capitalize">
                                    {payment?.gateway?.replace(/_/g, " ") || "N/A"}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-500">Status</span>
                                <span
                                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                                        order?.status === "placed"
                                            ? "bg-green-100 text-green-700"
                                            : order?.status === "pending"
                                              ? "bg-orange-100 text-orange-700"
                                              : "bg-red-100 text-red-700"
                                    }`}
                                >
                                    {order?.status || "Unknown"}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-4">
                    <Link
                        href="/account/orders"
                        className="flex-1 px-6 py-4 bg-white border-2 border-[#312e81] text-[#312e81] font-bold rounded-xl hover:bg-gray-50 transition-colors text-center flex items-center justify-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                            />
                        </svg>
                        View All Orders
                    </Link>
                    <Link
                        href="/"
                        className="flex-1 px-6 py-4 bg-[#312e81] text-white font-bold rounded-xl hover:bg-[#312e81]/90 transition-colors text-center flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
                    >
                        Continue Shopping
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M14 5l7 7m0 0l-7 7m7-7H3"
                            />
                        </svg>
                    </Link>
                </div>
            </div>
        </div>
    );
}
