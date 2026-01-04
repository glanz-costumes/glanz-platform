"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ProductGrid } from "@/components/product-grid";
import { FilterSidebar } from "@/components/product/filter-sidebar";
import { Product, ProductCard } from "@/components/product-card";

interface ProductsResponse {
    products: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export default function ProductsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [sortBy, setSortBy] = useState("created_at");

    // Get query params
    const search = searchParams.get("search") || "";
    const categoryId = searchParams.get("category_id") || "";
    const categorySlug = searchParams.get("category_slug") || "";
    const page = parseInt(searchParams.get("page") || "1");

    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (search) params.append("search", search);
            if (categoryId) params.append("category_id", categoryId);
            if (categorySlug) params.append("category_slug", categorySlug);
            params.append("page", page.toString());
            params.append("limit", "20");
            params.append("sort_by", sortBy);

            const res = await fetch(`/api/products?${params.toString()}`);
            if (!res.ok) {
                throw new Error("Failed to fetch products");
            }

            const data: ProductsResponse = await res.json();
            
            // Transform products to match ProductCard interface
            const transformedProducts: Product[] = data.products.map((p: any) => ({
                id: p.id,
                name: p.name,
                price: p.price,
                originalPrice: p.originalPrice,
                image: p.image || "",
                category: p.category?.name || "",
                slug: p.slug,
                isNew: false,
            }));

            setProducts(transformedProducts);
            setTotal(data.total);
            setCurrentPage(data.page);
        } catch (error) {
            console.error("Error fetching products:", error);
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }, [search, categoryId, categorySlug, page, sortBy]);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newSort = e.target.value;
        setSortBy(newSort);
        // Reset to page 1 when sorting changes
        const params = new URLSearchParams(searchParams.toString());
        params.set("sort_by", newSort);
        params.set("page", "1");
        router.push(`/products?${params.toString()}`);
    };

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
                                    {loading ? "Loading..." : `Showing ${products.length} of ${total} results`}
                                </span>
                            </div>

                            {/* Sort Dropdown */}
                            <div className="flex items-center gap-4 flex-1 sm:flex-none sm:w-auto">
                                <select
                                    value={sortBy}
                                    onChange={handleSortChange}
                                    className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 cursor-pointer w-full sm:w-auto"
                                >
                                    <option value="created_at">Newest First</option>
                                    <option value="price_asc">Price: Low to High</option>
                                    <option value="price_desc">Price: High to Low</option>
                                    <option value="name">Name: A to Z</option>
                                    <option value="rating">Highest Rated</option>
                                </select>
                            </div>
                        </div>

                        {/* Product Grid */}
                        {loading ? (
                            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 md:gap-6">
                                {[...Array(6)].map((_, i) => (
                                    <div key={i} className="animate-pulse">
                                        <div className="aspect-[3/4] bg-gray-200 rounded-2xl mb-4"></div>
                                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                                        <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                                    </div>
                                ))}
                            </div>
                        ) : products.length > 0 ? (
                            <ProductGrid title="" products={products} />
                        ) : (
                            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                                <p className="text-gray-500 text-lg">No products found.</p>
                                <p className="text-gray-400 text-sm mt-2">Try adjusting your filters.</p>
                            </div>
                        )}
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
