"use client";

import * as React from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, LayoutGrid, Table2, Plus, X } from "lucide-react";
import { SearchableCategorySelect } from "@/components/products";

interface ProductsToolbarProps {
    search: string;
    onSearchChange: (value: string) => void;
    statusFilter: string;
    onStatusFilterChange: (value: string) => void;
    categoryFilter: string;
    onCategoryFilterChange: (value: string) => void;
    listingModeFilter: string;
    onListingModeFilterChange: (value: string) => void;
    sortOrder: string;
    onSortOrderChange: (value: string) => void;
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
    listingModeFilter,
    onListingModeFilterChange,
    sortOrder,
    onSortOrderChange,
    categories,
    viewMode,
    onViewModeChange,
    hasActiveFilters,
    onClearFilters,
    productCount,
    selectedCount,
}: ProductsToolbarProps) {
    return (
        <div className="border-b" style={{ borderColor: "var(--admin-border)" }}>
            <div className="px-4 py-4 space-y-4">
                {/* Main Toolbar */}
                <div className="flex flex-col xl:flex-row gap-3 items-start xl:items-center">
                    {/* Left: Search and Filters */}
                    <div className="flex-1 flex flex-col lg:flex-row gap-3 min-w-0 w-full">
                        {/* Search */}
                        <div className="relative w-full lg:max-w-[340px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                            <Input
                                type="text"
                                placeholder="Search products..."
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                                className="pl-9 h-10"
                            />
                        </div>

                        {/* Status Filter */}
                        <Select
                            value={statusFilter === "" ? "all" : statusFilter}
                            onValueChange={(value) =>
                                onStatusFilterChange(value === "all" ? "" : value)
                            }
                        >
                            <SelectTrigger className="h-10 min-w-[135px] lg:min-w-[150px]">
                                <SelectValue placeholder="All status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All status</SelectItem>
                                <SelectItem value="true">Active</SelectItem>
                                <SelectItem value="false">Inactive</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Category Filter */}
                        <div className="min-w-[160px] lg:min-w-[180px]">
                            <SearchableCategorySelect
                                categories={categories}
                                value={categoryFilter}
                                onChange={onCategoryFilterChange}
                                placeholder="All categories"
                            />
                        </div>

                        {/* Listing Mode Filter */}
                        <Select
                            value={listingModeFilter === "" ? "all" : listingModeFilter}
                            onValueChange={(value) =>
                                onListingModeFilterChange(value === "all" ? "" : value)
                            }
                        >
                            <SelectTrigger className="h-10 min-w-[135px] lg:min-w-[150px]">
                                <SelectValue placeholder="Listing Mode" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Every mode</SelectItem>
                                <SelectItem value="single">Single Layout</SelectItem>
                                <SelectItem value="split_by_color">Split by Color</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Sort Order */}
                        <Select
                            value={sortOrder}
                            onValueChange={onSortOrderChange}
                        >
                            <SelectTrigger className="h-10 min-w-[140px] lg:min-w-[150px]">
                                <SelectValue placeholder="Sort by" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="newest">Newest First</SelectItem>
                                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                                <SelectItem value="name_asc">Name: A-Z</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Clear Filters */}
                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={onClearFilters}
                                className="whitespace-nowrap"
                            >
                                <X className="w-4 h-4 mr-1" />
                                Clear filters
                            </Button>
                        )}
                    </div>

                    {/* Right: View Toggle and Add Button */}
                    <div className="flex items-center gap-2 self-end xl:self-auto">
                        {/* View Toggle */}
                        <div className="flex items-center gap-1 p-1 rounded-xl border" style={{ borderColor: "var(--admin-border)" }}>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onViewModeChange("table")}
                                title="Table view"
                                className={viewMode === "table" ? "bg-blue-100 text-blue-700 hover:bg-blue-100" : ""}
                            >
                                <Table2 className="w-4 h-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onViewModeChange("grid")}
                                title="Grid view"
                                className={viewMode === "grid" ? "bg-blue-100 text-blue-700 hover:bg-blue-100" : ""}
                            >
                                <LayoutGrid className="w-4 h-4" />
                            </Button>
                        </div>

                        {/* Add Product Button */}
                        <Button
                            asChild
                            className="whitespace-nowrap inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
                            style={{ background: "var(--admin-secondary)", color: "#fff" }}
                        >
                            <Link href="/dashboard/products/new">
                                <Plus className="w-4 h-4" />
                                <span>Add Product</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Info Bar */}
                <div className="flex items-center justify-between text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    <span>
                        Showing {productCount} {productCount === 1 ? "product" : "products"}
                    </span>
                    {selectedCount > 0 && (
                        <span className="font-medium" style={{ color: "var(--admin-text)" }}>
                            {selectedCount} selected
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}

