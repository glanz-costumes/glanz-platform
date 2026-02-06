"use client";

import * as React from "react";
import { Product } from "@/stores/use-products-store";

interface StockManagementModalProps {
    product: Product;
    stockValue: string;
    onStockValueChange: (value: string) => void;
    onClose: () => void;
    onIncrement?: () => void;
    onDecrement?: () => void;
    onSave?: () => void;
    updating?: boolean;
}

export function StockManagementModal({
    product,
    stockValue,
    onStockValueChange,
    onClose,
    onIncrement,
    onDecrement,
    onSave,
    updating,
}: StockManagementModalProps) {
    const currentStock = parseInt(stockValue) || 0;
    const showLowStock = product.low_stock_threshold && currentStock > 0 && currentStock <= product.low_stock_threshold;
    const isOutOfStock = currentStock === 0;

    if (!product.track_inventory) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
                <div
                    className="rounded-xl w-full max-w-sm bg-white"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="px-6 pt-6 pb-4 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                                <h3 className="text-lg font-semibold truncate text-gray-900">
                                    Inventory Tracking Disabled
                                </h3>
                                <p className="text-sm mt-1 truncate text-gray-600">{product.name}</p>
                            </div>
                            <button
                                onClick={onClose}
                                className="ml-4 p-1.5 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0 text-gray-500"
                                aria-label="Close"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div className="px-6 py-6 text-center">
                        <p className="text-base mb-4 text-gray-900">
                            This product is set to &quot;Always Available&quot; because inventory tracking is disabled.
                        </p>
                        <p className="text-sm text-gray-600">
                            To manage stock, please enable &quot;Track Inventory&quot; in the product&apos;s edit page.
                        </p>
                    </div>
                    <div className="flex gap-3 px-6 pb-6 pt-4 border-t border-gray-200">
                        <button
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 transition-all hover:bg-gray-50 font-medium text-gray-700"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div
                className="rounded-xl w-full max-w-sm bg-white"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-6 pt-6 pb-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold truncate text-gray-900">Manage Stock</h3>
                            <p className="text-sm mt-1 truncate text-gray-600">{product.name}</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="ml-4 p-1.5 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0 text-gray-500"
                            aria-label="Close"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Stock Management */}
                <div className="px-6 py-6">
                    <label className="block text-sm font-medium mb-4 text-gray-900">Stock Quantity</label>

                    {/* Stock Input with +/- buttons */}
                    <div className="flex items-center gap-2 mb-4 w-full">
                        <button
                            onClick={onDecrement}
                            disabled={updating || currentStock <= 0}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg border-2 border-gray-300 transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 active:scale-95 flex items-center justify-center flex-shrink-0 text-gray-700"
                            aria-label="Decrease stock"
                        >
                            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                            </svg>
                        </button>

                        <input
                            type="number"
                            value={stockValue}
                            onChange={(e) => onStockValueChange(e.target.value)}
                            min="0"
                            className="flex-1 min-w-0 px-4 py-3 sm:py-4 rounded-lg border-2 outline-none text-center text-xl sm:text-2xl font-bold transition-all focus:ring-2 focus:ring-offset-0"
                            style={{
                                borderColor: showLowStock
                                    ? "#D97706"
                                    : isOutOfStock
                                    ? "#DC2626"
                                    : "#D1D5DB",
                                background: "#FFFFFF",
                                color: "#111827",
                            }}
                            onFocus={(e) => {
                                e.target.style.borderColor = "#2563EB";
                                e.target.style.boxShadow = "0 0 0 2px rgba(37, 99, 235, 0.1)";
                            }}
                            onBlur={(e) => {
                                e.target.style.borderColor = showLowStock
                                    ? "#D97706"
                                    : isOutOfStock
                                    ? "#DC2626"
                                    : "#D1D5DB";
                                e.target.style.boxShadow = "none";
                            }}
                            placeholder="0"
                            disabled={updating}
                        />

                        <button
                            onClick={onIncrement}
                            disabled={updating}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg border-2 border-gray-300 transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 active:scale-95 flex items-center justify-center flex-shrink-0 text-gray-700"
                            aria-label="Increase stock"
                        >
                            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                        </button>
                    </div>

                    {/* Status Indicator */}
                    {product.low_stock_threshold && (
                        <div className="mb-6">
                            {isOutOfStock ? (
                                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50">
                                    <svg className="w-4 h-4 flex-shrink-0 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                    <span className="text-xs font-medium text-red-600">Out of Stock</span>
                                </div>
                            ) : showLowStock ? (
                                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50">
                                    <svg className="w-4 h-4 flex-shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                    <span className="text-xs font-medium text-amber-600">
                                        Low Stock Alert (Threshold: {product.low_stock_threshold})
                                    </span>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-50">
                                    <svg className="w-4 h-4 flex-shrink-0 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="text-xs font-medium text-green-600">In Stock</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4 border-t border-gray-200">
                        <button
                            onClick={onClose}
                            disabled={updating}
                            className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 transition-all hover:bg-gray-50 disabled:opacity-50 font-medium text-gray-700"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onSave}
                            disabled={updating}
                            className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700"
                        >
                            {updating ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            )}
                            Save
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

