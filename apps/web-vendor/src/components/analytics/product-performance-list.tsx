/**
 * Product Performance List Component
 * Table/list showing top performing products
 */

"use client";

import * as React from "react";
import type { ProductPerformanceData } from "@/stores/use-analytics-store";

interface ProductPerformanceListProps {
    products: ProductPerformanceData[];
}

// Format currency
function formatCurrency(value: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
}

export function ProductPerformanceList({ products }: ProductPerformanceListProps) {
    if (!products || products.length === 0) {
        return (
            <div className="py-8 text-center text-gray-500">
                No product data available for this period
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            {/* Desktop Table */}
            <table className="hidden sm:table w-full">
                <thead>
                    <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            #
                        </th>
                        <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Product
                        </th>
                        <th className="text-right py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Orders
                        </th>
                        <th className="text-right py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Qty Sold
                        </th>
                        <th className="text-right py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Revenue
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {products.map((product, index) => (
                        <tr key={product.product_id} className="hover:bg-gray-50">
                            <td className="py-3 px-2 text-gray-500">{index + 1}</td>
                            <td className="py-3 px-2">
                                <p className="font-medium text-gray-900 truncate max-w-[200px]">
                                    {product.product_name}
                                </p>
                            </td>
                            <td className="py-3 px-2 text-right text-gray-600">{product.totalOrders}</td>
                            <td className="py-3 px-2 text-right text-gray-600">{product.totalQuantity}</td>
                            <td className="py-3 px-2 text-right font-medium text-gray-900">
                                {formatCurrency(product.totalRevenue)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Mobile Cards */}
            <div className="sm:hidden space-y-3">
                {products.map((product, index) => (
                    <div
                        key={product.product_id}
                        className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg"
                    >
                        <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-semibold text-indigo-600">{index + 1}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">{product.product_name}</p>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                                <span>{product.totalOrders} orders</span>
                                <span>{product.totalQuantity} units</span>
                            </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                            <p className="font-semibold text-gray-900">{formatCurrency(product.totalRevenue)}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
