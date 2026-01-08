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
        <div
            className="sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b"
            style={{
                background: "var(--admin-bg-card)",
                borderColor: "var(--admin-border)",
            }}
        >
            <div className="px-4 py-3 space-y-3">
                {/* Main Toolbar */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                    {/* Left: Search and Filters */}
                    <div className="flex-1 flex flex-col sm:flex-row gap-3 min-w-0">
                        {/* Search */}
                        <div className="relative flex-1 max-w-[380px]">
                            <svg
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                                style={{ color: "var(--admin-text-muted)" }}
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
                                className="w-full pl-9 pr-4 py-2 text-sm rounded border outline-none transition-all"
                                style={{
                                    borderColor: "var(--admin-border)",
                                    background: "var(--admin-bg-card)",
                                    color: "var(--admin-text)",
                                }}
                                onFocus={(e) => {
                                    e.target.style.borderColor = "var(--admin-secondary)";
                                    e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                }}
                                onBlur={(e) => {
                                    e.target.style.borderColor = "var(--admin-border)";
                                    e.target.style.boxShadow = "none";
                                }}
                            />
                        </div>

                        {/* Status Filter */}
                        <select
                            value={statusFilter}
                            onChange={(e) => onStatusFilterChange(e.target.value)}
                            className="px-3 py-2 text-sm rounded border outline-none transition-all min-w-[160px]"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg-card)",
                                color: "var(--admin-text)",
                            }}
                            onFocus={(e) => {
                                e.target.style.borderColor = "var(--admin-secondary)";
                                e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                            }}
                            onBlur={(e) => {
                                e.target.style.borderColor = "var(--admin-border)";
                                e.target.style.boxShadow = "none";
                            }}
                        >
                            <option value="">All status</option>
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>

                        {/* Category Filter */}
                        <select
                            value={categoryFilter}
                            onChange={(e) => onCategoryFilterChange(e.target.value)}
                            className="px-3 py-2 text-sm rounded border outline-none transition-all min-w-[180px]"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg-card)",
                                color: "var(--admin-text)",
                            }}
                            onFocus={(e) => {
                                e.target.style.borderColor = "var(--admin-secondary)";
                                e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                            }}
                            onBlur={(e) => {
                                e.target.style.borderColor = "var(--admin-border)";
                                e.target.style.boxShadow = "none";
                            }}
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
                                className="px-3 py-2 text-sm whitespace-nowrap transition-colors hover:opacity-80"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Clear filters
                            </button>
                        )}
                    </div>

                    {/* Right: View Toggle and Add Button */}
                    <div className="flex items-center gap-2">
                        {/* View Toggle */}
                        <div
                            className="flex items-center gap-1 p-1 rounded border"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg-card)",
                            }}
                        >
                            <button
                                onClick={() => onViewModeChange("table")}
                                className={`p-1.5 rounded transition-colors ${
                                    viewMode === "table" ? "bg-white shadow-sm" : ""
                                }`}
                                style={{
                                    color: viewMode === "table" ? "var(--admin-secondary)" : "var(--admin-text-muted)",
                                }}
                                title="Table view"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                            </button>
                            <button
                                onClick={() => onViewModeChange("grid")}
                                className={`p-1.5 rounded transition-colors ${
                                    viewMode === "grid" ? "bg-white shadow-sm" : ""
                                }`}
                                style={{
                                    color: viewMode === "grid" ? "var(--admin-secondary)" : "var(--admin-text-muted)",
                                }}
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
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded transition-colors hover:opacity-90 whitespace-nowrap"
                            style={{ background: "var(--admin-secondary)" }}
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                            Add product
                        </Link>
                    </div>
                </div>

                {/* Info Bar */}
                <div className="flex items-center justify-between text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    <span>
                        {selectedCount > 0 ? (
                            <span className="font-medium" style={{ color: "var(--admin-text)" }}>
                                {selectedCount} selected
                            </span>
                        ) : (
                            <span>
                                Showing {productCount} {productCount === 1 ? "product" : "products"}
                            </span>
                        )}
                    </span>
                </div>
            </div>
        </div>
    );
}

