"use client";

import * as React from "react";
import Link from "next/link";

interface ProductsEmptyProps {
    hasFilters: boolean;
    onClearFilters?: () => void;
}

export function ProductsEmpty({ hasFilters, onClearFilters }: ProductsEmptyProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
            <svg
                className="w-16 h-16 text-gray-400 mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {hasFilters ? "No products match your filters" : "No products yet"}
            </h3>
            <p className="text-sm text-gray-500 mb-6 text-center max-w-sm">
                {hasFilters
                    ? "Try adjusting your search or filters to find what you're looking for."
                    : "Get started by adding your first product to your catalog."}
            </p>
            {hasFilters ? (
                onClearFilters && (
                    <button
                        onClick={onClearFilters}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                        Clear filters
                    </button>
                )
            ) : (
                <Link
                    href="/dashboard/products/new"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Add product
                </Link>
            )}
        </div>
    );
}

