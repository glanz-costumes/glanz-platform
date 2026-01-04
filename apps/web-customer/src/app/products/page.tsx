"use client";

import { useState } from "react";
import { ProductGrid } from "@/components/product-grid";
import { FilterSidebar } from "@/components/product/filter-sidebar";
import { Product, ProductCard } from "@/components/product-card";
import { useFilterStore, type SortOption } from "@/stores/use-filter-store";

// Mock Data
const MOCK_PRODUCTS: Product[] = [
    {
        id: 1,
        name: "Premium Cotton T-Shirt",
        price: 1299,
        originalPrice: 1999,
        image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800",
        category: "Summer Collection",
        slug: "premium-cotton-t-shirt",
        isNew: true,
    },
    {
        id: 2,
        name: "Slim Fit Denim Jeans",
        price: 3499,
        image: "https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?auto=format&fit=crop&q=80&w=800",
        category: "Summer Collection",
        slug: "slim-fit-denim-jeans",
    },
    {
        id: 3,
        name: "Classic White Sneakers",
        price: 4999,
        originalPrice: 6999,
        image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&q=80&w=800",
        category: "Footwear",
        slug: "classic-white-sneakers",
    },
    {
        id: 4,
        name: "Leather Crossbody Bag",
        price: 2499,
        image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800",
        category: "Accessories",
        slug: "leather-crossbody-bag",
        isNew: true,
    },
    {
        id: 5,
        name: "Floral Summer Dress",
        price: 2999,
        originalPrice: 3999,
        image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&q=80&w=800",
        category: "Summer Collection",
        slug: "floral-summer-dress",
    },
    {
        id: 6,
        name: "Running Performance Shoes",
        price: 5499,
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=800",
        category: "Activewear",
        slug: "running-performance-shoes",
    },
];

export default function ProductsPage() {
    const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
    const { selectedCategories, priceRange, inStockOnly, sortOption, setSortOption } = useFilterStore();

    // Filter and Sort Logic
    const filteredProducts = MOCK_PRODUCTS.filter((product) => {
        // Category Filter
        if (selectedCategories.length > 0 && !selectedCategories.includes(product.category || "")) {
            return false;
        }

        // Price Range Filter
        if (product.price < priceRange[0] || product.price > priceRange[1]) {
            return false;
        }

        // In Stock Filter (Mock assumption: all mock products are in stock unless specified)
        if (inStockOnly) {
            // For mock purposes, let's say ID 2 is out of stock if we had a field
            // But we don't have an inStock field in Product type here, so we'll skip or assume true
            return true;
        }

        return true;
    }).sort((a, b) => {
        switch (sortOption) {
            case "price_asc":
                return a.price - b.price;
            case "price_desc":
                return b.price - a.price;
            case "newest":
                return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
            case "popularity":
            default:
                return 0;
        }
    });

    return (
        <div className="bg-gray-50 min-h-screen pb-8">
            {/* Header / Title Area */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-6 py-6">
                    <h1 className="text-2xl md:text-5xl font-bold text-gray-900 mb-2">All Products</h1>
                    <p className="text-gray-500 text-sm md:text-lg">
                        Discover our premium collection of fashion and accessories.
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-6 py-4">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Sidebar - Desktop */}
                    <div className="hidden lg:block w-72 flex-shrink-0">
                        <FilterSidebar />
                    </div>

                    {/* Main Content */}
                    <div className="flex-1">
                        {/* Toolbar */}
                        <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-4 flex flex-row flex-wrap sm:flex-nowrap justify-between items-center gap-4">
                            <div className="flex items-center gap-4 flex-1 sm:flex-none sm:w-auto">
                                {/* Mobile Filter Toggle */}
                                <button
                                    onClick={() => setIsMobileFiltersOpen(true)}
                                    className="lg:hidden flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-semibold transition-colors w-full sm:w-auto justify-center"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                                        />
                                    </svg>
                                    Filters
                                </button>
                                <span className="text-gray-500 text-sm hidden sm:block">
                                    Showing {filteredProducts.length} results
                                </span>
                            </div>

                            {/* Sort Dropdown */}
                            <div className="flex items-center gap-4 flex-1 sm:flex-none sm:w-auto">
                                <select
                                    value={sortOption}
                                    onChange={(e) => setSortOption(e.target.value as SortOption)}
                                    className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 cursor-pointer w-full sm:w-auto"
                                >
                                    <option value="newest">Newest First</option>
                                    <option value="price_asc">Price: Low to High</option>
                                    <option value="price_desc">Price: High to Low</option>
                                    <option value="popularity">Popularity</option>
                                </select>
                            </div>
                        </div>

                        {/* Product Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 md:gap-6">
                            {filteredProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Filter Slide-over */}
            <div
                className={`fixed inset-0 z-50 lg:hidden transition-all duration-300 ${isMobileFiltersOpen ? "visible" : "invisible"}`}
            >
                {/* Backdrop */}
                <div
                    className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${isMobileFiltersOpen ? "opacity-100" : "opacity-0"}`}
                    onClick={() => setIsMobileFiltersOpen(false)}
                />

                {/* Sidebar Panel */}
                <div
                    className={`absolute top-0 left-0 bottom-0 w-80 bg-white shadow-2xl transform transition-transform duration-300 flex flex-col ${isMobileFiltersOpen ? "translate-x-0" : "-translate-x-full"}`}
                >
                    <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                        <h3 className="font-bold text-xl">Filters</h3>
                        <button
                            onClick={() => setIsMobileFiltersOpen(false)}
                            className="p-2 -mr-2 text-gray-500 hover:bg-gray-100 rounded-full"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-6">
                        <FilterSidebar />
                    </div>
                    <div className="p-6 border-t border-gray-100 bg-gray-50">
                        <button
                            onClick={() => setIsMobileFiltersOpen(false)}
                            className="w-full py-3 bg-[var(--primary)] text-white font-bold rounded-xl shadow-lg hover:bg-[var(--primary)]/90 transition-colors"
                        >
                            Apply Filters
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
