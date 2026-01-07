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
                className="w-16 h-16 mb-4"
                style={{ color: "var(--admin-text-muted)" }}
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
            <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                {hasFilters ? "No products match your filters" : "No products yet"}
            </h3>
            <p className="text-sm mb-6 text-center max-w-sm" style={{ color: "var(--admin-text-muted)" }}>
                {hasFilters
                    ? "Try adjusting your search or filters to find what you're looking for."
                    : "Get started by adding your first product to your catalog."}
            </p>
            {hasFilters ? (
                onClearFilters && (
                    <button
                        onClick={onClearFilters}
                        className="px-4 py-2 text-sm font-medium rounded border transition-colors"
                        style={{
                            background: "var(--admin-bg-card)",
                            borderColor: "var(--admin-border)",
                            color: "var(--admin-text)",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = "var(--admin-bg-hover)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = "var(--admin-bg-card)";
                        }}
                    >
                        Clear filters
                    </button>
                )
            ) : (
                <Link
                    href="/dashboard/products/new"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded transition-colors hover:opacity-90"
                    style={{ background: "var(--admin-secondary)" }}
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

