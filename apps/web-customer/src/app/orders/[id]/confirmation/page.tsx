"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { resolveOrderItemImage } from "@/utils/order-images";

interface OrderItem {
    id: string;
    product_name: string;
    variant_name?: string | null;
    product_image_url?: string | null;
    unit_price: number;
    quantity: number;
    total_price: number;
    product?: {
        id?: string;
        primary_image_url?: string | null;
        image_urls?: string[] | null;
        product_colors?: Array<{
            color_name: string;
            product_color_images: Array<{
                image_url: string;
                sort_order?: number;
            }>;
        }> | null;
    } | null;
    variant?: {
        id?: string;
        color?: string | null;
        image_url?: string | null;
    } | null;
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

    // Countdown effect
    useEffect(() => {
        if (!order || loading) return;

        const timer = setInterval(() => {
            setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [order, loading]);

    // Redirect effect
    useEffect(() => {
        if (countdown === 0 && order && !loading) {
            router.push(`/orders/${orderId}`);
        }
    }, [countdown, router, orderId, order, loading]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3 sm:mb-4"></div>
                    <p className="text-sm sm:text-base text-gray-600">Loading order details...</p>
                </div>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
                <div className="text-center">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                        <svg
                            className="w-6 h-6 sm:w-8 sm:h-8 text-red-600"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Order Not Found</h1>
                    <p className="text-sm sm:text-base text-gray-500 mb-6 sm:mb-8">
                        {error || "The order you're looking for doesn't exist."}
                    </p>
                    <Link
                        href="/account"
                        className="px-5 sm:px-6 py-2.5 sm:py-3 bg-primary text-white text-sm sm:text-base font-semibold rounded-lg hover:bg-primary/90 transition-colors"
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
        <div className="min-h-screen pb-8 sm:pb-12">
            <div className="container mx-auto px-3 sm:px-4 py-6 sm:py-8 max-w-3xl">
                {/* Success Header */}
                <div className="text-center mb-6 sm:mb-8">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                        <svg
                            className="w-6 h-6 sm:w-8 sm:h-8 text-white"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-[#1e1b4b] mb-1.5 sm:mb-2">Order Placed!</h1>
                    <p className="text-sm sm:text-base text-gray-500 px-2">
                        Thank you for your order. We&apos;ve received your order and will begin processing it right away.
                    </p>
                    <p className="text-xs sm:text-sm text-gray-400 mt-2">
                        Redirecting to orders in <span className="font-bold text-[#312e81]">{countdown}</span> seconds...
                    </p>
                </div>

                {/* Main Content Card */}
                <div className="bg-background rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-4 sm:mb-6">
                    {/* Order Info Header */}
                    <div className="flex flex-col sm:flex-row justify-between p-4 sm:p-6 border-b border-gray-100">
                        <div className="mb-3 sm:mb-0">
                            <p className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">
                                Order Number
                            </p>
                            <p className="text-base sm:text-lg font-bold text-[#312e81]">#{order.order_number}</p>
                        </div>
                        <div className="text-left sm:text-right">
                            <p className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">
                                Order Date
                            </p>
                            <p className="text-sm sm:text-base text-gray-900 font-medium">
                                {new Date(order.created_at).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                })}
                            </p>
                        </div>
                    </div>

                    <div className="p-4 sm:p-6">
                        <h2 className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 sm:mb-4">
                            Order Items
                        </h2>
                        <div className="space-y-4 sm:space-y-6 mb-6 sm:mb-8">
                            {order.order_items.map((item) => (
                                <div key={item.id} className="flex gap-3 sm:gap-4">
                                    <div className="relative w-14 h-16 sm:w-20 sm:h-24 rounded-md overflow-hidden shrink-0 border border-gray-200 bg-neutral-100">
                                        {(() => {
                                            const imageUrl = resolveOrderItemImage({
                                                product_image_url: item.product_image_url,
                                                variant: item.variant,
                                                product: item.product,
                                            });
                                            return imageUrl && imageUrl !== "/placeholder.png" ? (
                                                <Image
                                                    src={imageUrl}
                                                    alt={item.product_name}
                                                    fill
                                                    sizes="80px"
                                                    className="object-cover"
                                                />
                                            ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                <svg
                                                    className="w-6 h-6 sm:w-8 sm:h-8"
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
                                            );
                                        })()}
                                    </div>
                                    <div className="flex-1 flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-xs sm:text-base line-clamp-2">
                                                {item.product_name}
                                            </h3>
                                            {item.variant_name && (
                                                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                                                    Size: {item.variant_name}
                                                </p>
                                            )}
                                            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Qty: {item.quantity}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-sm sm:text-base text-gray-900">
                                                ₹{item.total_price.toLocaleString()}
                                            </p>
                                            <p className="text-[10px] sm:text-xs text-gray-400 mt-0.5">
                                                ₹{item.unit_price.toLocaleString()} each
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Summary Section inside the card */}
                        <div className="rounded-lg p-4 sm:p-6">
                            <h3 className="text-xs sm:text-sm font-bold text-gray-900 mb-3 sm:mb-4">Order Summary</h3>
                            <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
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
                                <div className="flex justify-between items-center pt-2 sm:pt-3 border-t border-gray-200 mt-2 sm:mt-3">
                                    <span className="font-bold text-sm sm:text-base text-gray-900">Total</span>
                                    <span className="font-bold text-lg sm:text-xl text-[#312e81]">
                                        ₹{order.total_amount.toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
                    {/* Shipping Address */}
                    <div className="bg-background rounded-xl p-4 sm:p-6 border border-gray-100 shadow-sm h-full">
                        <div className="flex items-center gap-2 mb-3 sm:mb-4">
                            <svg
                                className="w-4 h-4 sm:w-5 sm:h-5 text-[#312e81]"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                                />
                            </svg>
                            <h2 className="font-bold text-sm sm:text-base text-gray-900">Shipping Address</h2>
                        </div>
                        {order.shipping_address && (
                            <div className="text-xs sm:text-sm text-gray-600 space-y-0.5 sm:space-y-1">
                                <p className="font-bold text-gray-900 uppercase text-[10px] sm:text-xs mb-1.5 sm:mb-2">
                                    {order.shipping_address.full_name}
                                </p>
                                <p>{order.shipping_address.address_line1}</p>
                                {order.shipping_address.address_line2 && <p>{order.shipping_address.address_line2}</p>}
                                <p>
                                    {order.shipping_address.city}, {order.shipping_address.state} -{" "}
                                    {order.shipping_address.pincode}
                                </p>
                                <p className="mt-1.5 sm:mt-2 flex items-center gap-1.5 sm:gap-2">
                                    <svg
                                        className="w-2.5 h-2.5 sm:w-3 sm:h-3"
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
                                    {order.shipping_address.phone}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Payment Information */}
                    <div className="bg-background rounded-xl p-4 sm:p-6 border border-gray-100 shadow-sm h-full">
                        <div className="flex items-center gap-2 mb-3 sm:mb-4">
                            <svg
                                className="w-4 h-4 sm:w-5 sm:h-5 text-[#312e81]"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                                />
                            </svg>
                            <h2 className="font-bold text-sm sm:text-base text-gray-900">Payment Information</h2>
                        </div>
                        <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-500">Method</span>
                                <span className="font-medium text-gray-900 capitalize">
                                    {payment?.gateway?.replace(/_/g, " ") || "N/A"}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-500">Status</span>
                                <span
                                    className={`px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase ${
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
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                    <Link
                        href="/account/orders"
                        className="flex-1 px-4 sm:px-6 py-3 sm:py-4 border-2 border-[#312e81] text-[#312e81] text-sm sm:text-base font-bold rounded-xl hover:bg-gray-50 transition-colors text-center flex items-center justify-center gap-2"
                    >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                        className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-[#312e81] text-white text-sm sm:text-base font-bold rounded-xl hover:bg-[#312e81]/90 transition-colors text-center flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
                    >
                        Continue Shopping
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
