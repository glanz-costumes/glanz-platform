/**
 * Order Items List Component
 * Displays order items with product images, variants, and pricing
 */

"use client";

import * as React from "react";
import type { OrderItem } from "@/domain/orders";

interface OrderItemsListProps {
    items: OrderItem[];
    subtotal: number;
    taxAmount: number;
    shippingAmount: number;
    discountAmount: number;
    commissionAmount: number;
    totalAmount: number;
    coupon?: {
        code: string;
        name: string;
    } | null;
    showTotals?: boolean;
}

// Format currency
function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

// Product image with fallback
function ProductImage({ src, alt }: { src: string | null; alt: string }) {
    const [hasError, setHasError] = React.useState(false);

    if (!src || hasError) {
        return (
            <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                </svg>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            className="w-16 h-16 rounded-lg object-cover"
            onError={() => setHasError(true)}
        />
    );
}

export function OrderItemsList({
    items,
    subtotal,
    taxAmount,
    shippingAmount,
    discountAmount,
    commissionAmount,
    totalAmount,
    coupon,
    showTotals = true,
}: OrderItemsListProps) {
    return (
        <div className="space-y-4">
            {/* Items list */}
            <div className="divide-y divide-gray-100">
                {items.map((item) => (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex gap-4">
                            <ProductImage src={item.product_image_url} alt={item.product_name} />
                            <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-gray-900 truncate">{item.product_name}</h4>
                                {item.variant_name && (
                                    <p className="text-sm text-gray-500">{item.variant_name}</p>
                                )}
                                <div className="flex items-center gap-4 mt-1 text-sm">
                                    <span className="text-gray-500">Qty: {item.quantity}</span>
                                    <span className="text-gray-500">@ {formatCurrency(item.unit_price)}</span>
                                </div>
                                {item.is_returned && (
                                    <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 text-xs font-medium text-orange-700 bg-orange-100 rounded-full">
                                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                                            />
                                        </svg>
                                        Returned
                                    </span>
                                )}
                            </div>
                            <div className="text-right">
                                <p className="font-medium text-gray-900">{formatCurrency(item.total_price)}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Totals */}
            {showTotals && (
                <div className="border-t border-gray-200 pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Subtotal</span>
                        <span className="text-gray-900">{formatCurrency(subtotal)}</span>
                    </div>
                    {shippingAmount > 0 && (
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Shipping</span>
                            <span className="text-gray-900">{formatCurrency(shippingAmount)}</span>
                        </div>
                    )}
                    {taxAmount > 0 && (
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Tax</span>
                            <span className="text-gray-900">{formatCurrency(taxAmount)}</span>
                        </div>
                    )}
                    {discountAmount > 0 && (
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">
                                {coupon ? `Discount (${coupon.code})` : "Discount"}
                            </span>
                            <span className="text-green-600">-{formatCurrency(discountAmount)}</span>
                        </div>
                    )}
                    {commissionAmount > 0 && (
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Platform Commission</span>
                            <span className="text-gray-500">-{formatCurrency(commissionAmount)}</span>
                        </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-gray-200">
                        <span className="font-semibold text-gray-900">Total</span>
                        <span className="font-semibold text-gray-900 text-lg">{formatCurrency(totalAmount)}</span>
                    </div>
                </div>
            )}
        </div>
    );
}

// Compact version for order list
interface OrderItemsCompactProps {
    items: OrderItem[];
    maxDisplay?: number;
}

export function OrderItemsCompact({ items, maxDisplay = 3 }: OrderItemsCompactProps) {
    const displayItems = items.slice(0, maxDisplay);
    const remainingCount = items.length - maxDisplay;

    return (
        <div className="flex items-center gap-1">
            {displayItems.map((item, index) => (
                <div key={item.id} className="relative" style={{ marginLeft: index > 0 ? "-8px" : "0" }}>
                    {item.product_image_url ? (
                        <img
                            src={item.product_image_url}
                            alt={item.product_name}
                            className="w-8 h-8 rounded-md object-cover border-2 border-white"
                        />
                    ) : (
                        <div className="w-8 h-8 rounded-md bg-gray-100 border-2 border-white flex items-center justify-center">
                            <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                                />
                            </svg>
                        </div>
                    )}
                </div>
            ))}
            {remainingCount > 0 && (
                <span className="ml-1 text-xs text-gray-500">+{remainingCount} more</span>
            )}
        </div>
    );
}
