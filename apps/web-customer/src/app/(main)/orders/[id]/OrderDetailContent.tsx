"use client";

import Link from "next/link";
import Image from "next/image";
import { format } from "date-fns";
import { Download, Home, User, CheckCircle, Circle, ArrowLeft } from "lucide-react";
import { formatPrice } from "@/lib/formatters";
import type { Order, OrderItem } from "@glanz/contracts";

// Extended types to match the query result
interface OrderDetail extends Order {
    items: (OrderItem & {
        product: {
            id: string;
            name: string;
            slug: string;
            images: string[];
            description: string;
        };
    })[];
    shipping_address: {
        id: string;
        name: string;
        phone: string;
        address_line1: string;
        address_line2?: string;
        city: string;
        state: string;
        postal_code: string;
        country: string;
        type: string;
    };
}

interface OrderDetailContentProps {
    order: OrderDetail;
}

import { useSearchParams } from "next/navigation";
// check imports

export default function OrderDetailContent({ order }: OrderDetailContentProps) {
    const searchParams = useSearchParams();
    const highlightItemId = searchParams.get("itemId");

    // const isDelivered = order.status === "delivered";
    const statusSteps = [
        { key: "confirmed", label: "Order Confirmed", date: order.created_at },
        { key: "shipped", label: "Shipped", date: undefined }, // In a real app, these dates would come from DB
        { key: "out_for_delivery", label: "Out For Delivery", date: undefined },
        { key: "delivered", label: "Delivered", date: order.delivered_at },
    ];

    // Calculate current step index based on status
    const getCurrentStepIndex = (status: string) => {
        switch (status) {
            case "pending":
            case "confirmed":
                return 0;
            case "processing":
            case "shipped":
                return 1;
            case "out_for_delivery":
                return 2;
            case "delivered":
                return 3;
            default:
                return 0;
        }
    };
    console.log(order.items);

    const currentStep = getCurrentStepIndex(order.status);

    // Sort items so the highlighted one is first
    const sortedItems = [...(order.items || [])].sort((a, b) => {
        if (a.product_id === highlightItemId) return -1;
        if (b.product_id === highlightItemId) return 1;
        return 0;
    });

    const mainItem = sortedItems?.[0];
    const otherItems = sortedItems?.slice(1) || [];

    if (!mainItem) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <div className="bg-white shadow-sm sticky top-0 z-10 w-full">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
                        <Link href="/orders" className="p-2 -ml-2 text-gray-500 hover:text-gray-700">
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <h1 className="text-lg font-medium text-gray-900">Order Details</h1>
                        <div className="ml-auto text-sm text-gray-500">Order ID: #{order.id.slice(0, 8).toUpperCase()}</div>
                    </div>
                </div>
                <div className="flex-1 flex items-center justify-center p-8">
                    <div className="text-center">
                        <p className="text-gray-500">This order has no items.</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-12">
            {/* Header */}
            <div className="bg-white shadow-sm sticky top-0 z-10 w-full">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
                    <Link href="/orders" className="p-2 -ml-2 text-gray-500 hover:text-gray-700">
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <h1 className="text-lg font-medium text-gray-900">Order Details</h1>
                    <div className="ml-auto text-sm text-gray-500">Order ID: #{order.order_number.toUpperCase()}</div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Left Column: Tracking & Items */}
                    <div className="flex-1 space-y-6">
                        {/* Main Item Section */}
                        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                            {/* Product Info Header */}
                            <Link
                                href={`/products/${mainItem.product.slug}`}
                                className="p-6 border-b border-gray-100 flex gap-4 sm:gap-6"
                            >
                                <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-md overflow-hidden bg-gray-50 border border-gray-100">
                                    <Image
                                        src={mainItem.product_image_url || "/placeholder.png"}
                                        alt={mainItem.product_name}
                                        fill
                                        className="object-contain p-2"
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <Link href={`/products/${mainItem.product.slug}`} className="block">
                                        <h3 className="font-medium text-gray-900 hover:text-primary transition-colors line-clamp-2 mb-1 text-lg">
                                            {mainItem.product_name}
                                        </h3>
                                    </Link>
                                    <div className="text-sm text-gray-500 mb-2">
                                        {/* Description removed as it relies on joined product data */}
                                        {mainItem.variant_name && (
                                            <span className="mr-3 bg-gray-100 px-2 py-0.5 rounded text-xs text-gray-700">
                                                {mainItem.variant_name}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xl font-bold text-gray-900 mt-2">
                                        {formatPrice(mainItem.unit_price)}
                                        {mainItem.quantity > 1 && (
                                            <span className="text-sm font-normal text-gray-500 ml-2">
                                                x {mainItem.quantity}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </Link>

                            {/* Tracking Timeline */}
                            {order.status !== "cancelled" && order.status !== "returned" && (
                                <div className="p-6 bg-gray-50/50">
                                    <div className="relative pl-2 pb-2">
                                        {statusSteps.map((step, idx) => {
                                            const isCompleted = idx <= currentStep;
                                            const isLast = idx === statusSteps.length - 1;

                                            // Determine line color
                                            let lineColor = "bg-gray-200";
                                            if (idx < currentStep) {
                                                lineColor = "bg-green-500";
                                            }

                                            return (
                                                <div key={step.key} className={`relative pl-8 ${!isLast ? "pb-8" : ""}`}>
                                                    {/* Line */}
                                                    {!isLast && (
                                                        <div
                                                            className={`absolute left-[11px] top-6 bottom-0 w-0.5 ${lineColor}`}
                                                        />
                                                    )}

                                                    {/* Dot/Icon */}
                                                    <div className="absolute left-0 top-1">
                                                        {isCompleted ? (
                                                            <CheckCircle className="w-6 h-6 text-green-500 fill-green-50" />
                                                        ) : (
                                                            <Circle className="w-6 h-6 text-gray-300 fill-white" />
                                                        )}
                                                    </div>

                                                    {/* Content */}
                                                    <div>
                                                        <p
                                                            className={`text-sm font-medium ${isCompleted ? "text-gray-900" : "text-gray-400"}`}
                                                        >
                                                            {step.label}
                                                            {isCompleted && step.date && (
                                                                <span className="font-normal text-gray-500 ml-2">
                                                                    , {format(new Date(step.date), "MMM dd, yyyy")}
                                                                </span>
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Rating Section */}
                        {/* <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
                            <h3 className="font-medium text-gray-900 mb-4">Rate your experience</h3>

                            <div className="mb-4">
                                <div className="flex gap-2 mb-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button key={star} className="focus:outline-none group">
                                            <Star className="w-8 h-8 text-gray-300 group-hover:text-yellow-400 transition-colors" />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <div className="flex-1 bg-gray-50 rounded-lg border border-gray-200 p-3 flex items-center gap-3 text-gray-500 cursor-text">
                                    <span className="text-sm">Write a review...</span>
                                </div>
                                <button className="px-4 py-2 bg-white border border-primary text-primary rounded-lg text-sm font-medium hover:bg-primary/5 transition-colors">
                                    Write Review
                                </button>
                            </div>
                        </div> */}

                        {/* Other Items Section */}
                        {otherItems.length > 0 && (
                            <div className="space-y-4">
                                <h3 className="font-medium text-gray-500 text-sm uppercase tracking-wider ml-1">
                                    Other Items In This Order
                                </h3>
                                {otherItems.map((item) => (
                                    <div
                                        key={item.id}
                                        className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm flex gap-4 relative group"
                                    >
                                        <Link
                                            href={`/orders/${order.id}?itemId=${item.product_id}`}
                                            className="absolute inset-0 z-10"
                                            aria-label={`View details for ${item.product_name}`}
                                        />
                                        <div className="relative w-16 h-16 shrink-0 rounded-md overflow-hidden bg-gray-50 border border-gray-100">
                                            <Image
                                                src={item.product_image_url || "/placeholder.png"}
                                                alt={item.product_name}
                                                fill
                                                className="object-contain p-1"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0 flex items-center justify-between">
                                            <div>
                                                <h4 className="font-medium text-gray-900 group-hover:text-primary transition-colors line-clamp-2 text-sm leading-snug mb-1">
                                                    {item.product_name}
                                                </h4>
                                                <p className="text-xs text-gray-500">
                                                    {item.variant_name && <span>{item.variant_name} • </span>}
                                                    Qty: {item.quantity}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Right Column: Address & Price */}
                    <div className="w-full lg:w-96 space-y-4">
                        {/* Delivery Details */}
                        <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm">
                            <h3 className="font-semibold text-gray-900 mb-4 border-b border-gray-100 pb-3">
                                Delivery details
                            </h3>

                            <div className="space-y-4">
                                <div className="flex gap-3">
                                    <div className="mt-0.5">
                                        <Home className="w-5 h-5 text-gray-400" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900 text-sm">{order.shipping_address?.name}</p>
                                        <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                                            {order.shipping_address?.address_line1}
                                            {order.shipping_address?.address_line2 &&
                                                `, ${order.shipping_address.address_line2}`}
                                            <br />
                                            {order.shipping_address?.city}, {order.shipping_address?.state} -{" "}
                                            {order.shipping_address?.postal_code}
                                            <br />
                                            {order.shipping_address?.country}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <div className="mt-0.5">
                                        <User className="w-5 h-5 text-gray-400" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900 text-sm">Phone number</p>
                                        <p className="text-sm text-gray-500 mt-1">{order.shipping_address?.phone}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Price Details */}
                        <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm">
                            <h3 className="font-semibold text-gray-900 mb-4 border-b border-gray-100 pb-3">
                                Price details
                            </h3>

                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between text-gray-600">
                                    <span>Original Price</span>
                                    {/* Mocking List price as 25% more for visual */}
                                    <span className="line-through">{formatPrice(mainItem.total_price * 1.25)}</span>
                                </div>
                                <div className="flex justify-between text-gray-600">
                                    <span>Special Price</span>
                                    <span>{formatPrice(mainItem.total_price)}</span>
                                </div>
                                <div className="flex justify-between text-green-600">
                                    <span>Discount</span>
                                    <span>-{formatPrice(mainItem.total_price * 0.25)}</span>
                                </div>
                                <div className="flex justify-between text-gray-900 font-medium border-t border-dashed border-gray-200 pt-3">
                                    <span>Total Amount</span>
                                    <span>{formatPrice(mainItem.total_price)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Download Invoice */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
                            <h3 className="text-sm font-medium text-gray-900 mb-3">Invoice</h3>
                            <button className="w-full flex items-center justify-center gap-2 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                                <Download className="w-4 h-4" />
                                Download Invoice
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
