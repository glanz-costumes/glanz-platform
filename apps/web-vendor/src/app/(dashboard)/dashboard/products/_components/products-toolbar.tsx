"use client";

import * as React from "react";
import Link from "next/link";

interface ProductsToolbarProps {
    search: string;
    onSearchChange: (value: string) => void;
    statusFilter: string;
    onStatusFilterChange: (value: string) => void;
    categoryFilter: string;
    onCategoryFilterChange: (value: string) => void;
    categories: Array<{ id: string; name: string }>;
    viewMode: "table" | "grid";
    onViewModeChange: (mode: "table" | "grid") => void;
    hasActiveFilters: boolean;
    onClearFilters: () => void;
    productCount: number;
    selectedCount: number;
}

export function ProductsToolbar({
    search,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    categoryFilter,
    onCategoryFilterChange,
    categories,
    viewMode,
    onViewModeChange,
    hasActiveFilters,
    onClearFilters,
    productCount,
    selectedCount,
}: ProductsToolbarProps) {
    return (
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b">
            <div className="px-4 py-3 space-y-3">
                {/* Main Toolbar */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                    {/* Left: Search and Filters */}
                    <div className="flex-1 flex flex-col sm:flex-row gap-3 min-w-0">
                        {/* Search */}
                        <div className="relative flex-1 max-w-[380px]">
                            <svg
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-gray-400"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search products..."
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 text-sm rounded-md border border-gray-300 bg-white outline-none transition-all focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>

                        {/* Status Filter */}
                        <select
                            value={statusFilter}
                            onChange={(e) => onStatusFilterChange(e.target.value)}
                            className="px-3 py-2 text-sm rounded-md border border-gray-300 bg-white outline-none transition-all focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-w-[160px]"
                        >
                            <option value="">All status</option>
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>

                        {/* Category Filter */}
                        <select
                            value={categoryFilter}
                            onChange={(e) => onCategoryFilterChange(e.target.value)}
                            className="px-3 py-2 text-sm rounded-md border border-gray-300 bg-white outline-none transition-all focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-w-[180px]"
                        >
                            <option value="">All categories</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>

                        {/* Clear Filters */}
                        {hasActiveFilters && (
                            <button
                                onClick={onClearFilters}
                                className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 whitespace-nowrap"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>

                    {/* Right: View Toggle and Add Button */}
                    <div className="flex items-center gap-2">
                        {/* View Toggle */}
                        <div className="flex items-center gap-1 p-1 rounded-md border border-gray-300 bg-white">
                            <button
                                onClick={() => onViewModeChange("table")}
                                className={`p-1.5 rounded transition-colors ${
                                    viewMode === "table"
                                        ? "bg-gray-100 text-gray-900"
                                        : "text-gray-500 hover:text-gray-700"
                                }`}
                                title="Table view"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                            </button>
                            <button
                                onClick={() => onViewModeChange("grid")}
                                className={`p-1.5 rounded transition-colors ${
                                    viewMode === "grid"
                                        ? "bg-gray-100 text-gray-900"
                                        : "text-gray-500 hover:text-gray-700"
                                }`}
                                title="Grid view"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                </svg>
                            </button>
                        </div>

                        {/* Add Product Button */}
                        <Link
                            href="/dashboard/products/new"
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                            Add product
                        </Link>
                    </div>
                </div>

                {/* Info Bar */}
                <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>
                        {selectedCount > 0 ? (
                            <span className="font-medium">{selectedCount} selected</span>
                        ) : (
                            <span>Showing {productCount} {productCount === 1 ? "product" : "products"}</span>
                        )}
                    </span>
                </div>
            </div>
        </div>
    );
}

