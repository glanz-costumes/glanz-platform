"use client";

import { useState, useEffect, useRef } from "react";
import { ProductCard, type Product } from "@/components/product-card";
import { FilterSidebar } from "@/components/product/filter-sidebar";
import { useFilterStore, type SortOption } from "@/stores/use-filter-store";
import { useProductFilters } from "@/hooks/use-product-filters";
import { type Category } from "@glanz/supabase-client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ProductSkeleton, ProductGridSkeleton } from "@/components/product/product-skeleton";

const PRODUCTS_PER_PAGE = 20;

interface ProductListingProps {
    products: Product[];
    totalCount?: number;
    nextCursor?: string;
    initialCategories: Category[];
    isFallback?: boolean;
}

export function ProductListing({
    products: initialProducts,
    totalCount: initialTotalCount,
    nextCursor: initialNextCursor,
    initialCategories,
    isFallback = false,
}: ProductListingProps) {
    const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);

    const {
        sortOption,
        setSortOption,
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        showDeals,
        searchQuery,
        vendorId,
    } = useFilterStore();

    // Initialize filter sync (URL <-> Store) and get hydration state
    const { isHydratedRef } = useProductFilters();

    // Fetch products using React Query for better caching and infinite scroll
    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        isError,
        refetch,
    } = useInfiniteQuery({
        queryKey: [
            "products",
            selectedCategories,
            selectedGenders,
            selectedAgeGroups,
            priceRange,
            sortOption,
            includeOutOfStock,
            showDeals,
            searchQuery,
            vendorId,
        ],
        queryFn: async ({ pageParam = null }) => {
            const params = new URLSearchParams();
            params.set("limit", PRODUCTS_PER_PAGE.toString());
            if (pageParam) params.set("cursor", pageParam as string);

            if (selectedCategories.length > 0) {
                selectedCategories.forEach((slug) => params.append("category", slug));
            }
            if (selectedGenders.length > 0) {
                selectedGenders.forEach((g) => params.append("gender", g));
            }
            if (selectedAgeGroups.length > 0) {
                selectedAgeGroups.forEach((a) => params.append("age_group", a));
            }
            if (priceRange[0] > 0) {
                params.set("min_price", priceRange[0].toString());
            }
            if (priceRange[1] < 10000) {
                params.set("max_price", priceRange[1].toString());
            }
            if (sortOption !== "newest") {
                params.set("sort", sortOption);
            }
            if (includeOutOfStock) {
                params.set("include_out_of_stock", "true");
            }
            if (showDeals) {
                params.set("deals", "true");
            }
            if (searchQuery) {
                params.set("search", searchQuery);
            }
            if (vendorId) {
                params.set("vendor_id", vendorId);
            }

            const response = await fetch(`/api/products?${params.toString()}`);
            if (!response.ok) throw new Error("Failed to fetch products");
            return response.json();
        },
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
        initialData: {
            pages: [
                {
                    products: initialProducts,
                    totalCount: initialTotalCount || initialProducts.length,
                    nextCursor: initialNextCursor || null,
                },
            ],
            pageParams: [null],
        },
        enabled: isHydratedRef.current,
        staleTime: 5 * 60 * 1000, // 5 minutes cache
    });

    const queryProducts = data?.pages.flatMap((page) => page.products) || [];
    const products = isFallback && queryProducts.length === 0 ? initialProducts : queryProducts;
    const totalCount = data?.pages[0]?.totalCount ?? initialTotalCount ?? products.length;

    // Intersection Observer for infinite scroll
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !hasNextPage || isFetchingNextPage) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    fetchNextPage();
                }
            },
            { rootMargin: "400px" },
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

    return (
        <div className="container mx-auto px-3 sm:px-6 py-3 sm:py-4 relative">


            <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
                {/* Sidebar - Desktop */}
                <div className="hidden lg:block w-72 shrink-0">
                    <FilterSidebar initialCategories={initialCategories} />
                </div>

                {/* Main Content */}
                <div className="flex-1">
                    {/* Toolbar - Sticky on mobile below header */}
                    <div className="sticky top-[108px] lg:static z-30 bg-white lg:bg-transparent rounded-b-xl lg:rounded-none lg:border-none border-b border-gray-100 lg:p-0 p-2 mb-4 flex items-center justify-between gap-2 shadow-sm lg:shadow-none -mx-3 px-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
                        <div className="flex items-center gap-2 flex-1">
                            {/* Mobile Filter Toggle */}
                            <button
                                onClick={() => setIsMobileFiltersOpen(true)}
                                className="lg:hidden flex items-center gap-2 flex-1 justify-center py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-100 rounded-lg text-xs font-bold text-gray-900 transition-all active:scale-95"
                            >
                                <svg
                                    className="w-4 h-4 text-primary"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                                    />
                                </svg>
                                FILTER
                            </button>
                            
                            <span className="text-gray-400 text-[10px] hidden sm:block font-medium">
                                {products.length} Items
                            </span>
                        </div>

                        {/* Sort Dropdown */}
                        <div className="flex items-center gap-2 flex-1 lg:flex-none">
                            <div className="relative flex-1 lg:w-48">
                                <select
                                    value={sortOption}
                                    onChange={(e) => setSortOption(e.target.value as SortOption)}
                                    className="w-full pl-3 pr-8 py-2.5 bg-gray-50 border border-gray-100 rounded-lg text-xs font-bold text-gray-900 focus:outline-none appearance-none cursor-pointer transition-all active:scale-95"
                                >
                                    <option value="newest">NEWEST</option>
                                    <option value="price_asc">PRICE: LOW-HIGH</option>
                                    <option value="price_desc">PRICE: HIGH-LOW</option>
                                    <option value="popularity">POPULAR</option>
                                    <option value="most_viewed">TRENDING</option>
                                </select>
                                <svg className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Product Grid */}
                    {isFallback && (
                         <div className="mb-6 flex flex-col gap-1">
                            <h2 className="text-2xl font-bold text-gray-900 font-playfair-custom">
                                Recommended for You
                            </h2>
                            <p className="text-gray-500 text-sm">Since this category is currently empty, you might like these items</p>
                        </div>
                    )}
                    
                    {isLoading ? (
                        <ProductGridSkeleton count={8} />
                    ) : products.length > 0 ? (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 md:gap-6">
                                {products.map((product) => (
                                    <ProductCard key={product.id} product={product} />
                                ))}
                            </div>

                            {/* Sentinel element for infinite scroll */}
                            <div ref={sentinelRef} className="h-4" />

                            {/* Loading more indicator */}
                            {isFetchingNextPage && (
                                <div className="mt-4">
                                     <ProductGridSkeleton count={4} />
                                </div>
                            )}

                            {/* End of results message */}
                            {/* {!hasMore && products.length > 0 && (
                                <div className="text-center py-8 text-gray-500">
                                    You&apos;ve reached the end of the results
                                </div>
                            )} */}
                        </>
                    ) : (
                        <div className="text-center py-20 px-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-6">
                                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">No products found</h3>
                            <p className="text-gray-500 mb-8 max-w-md mx-auto">
                                We couldn&apos;t find any products matching your current filters. Try adjusting your selection or clearing all filters.
                            </p>
                            <button
                                onClick={() => {
                                    useFilterStore.getState().resetFilters();
                                    // Also clear search query if any
                                    useFilterStore.getState().setSearchQuery("");
                                }}
                                className="inline-flex items-center px-6 py-3 bg-(--primary) text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5"
                            >
                                Clear all filters
                            </button>
                        </div>
                    )}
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
                    className={`absolute top-0 left-0 bottom-0 w-[85%] max-w-80 bg-background shadow-2xl transform transition-transform duration-300 flex flex-col ${isMobileFiltersOpen ? "translate-x-0" : "-translate-x-full"}`}
                >
                    <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between">
                        <h3 className="font-bold text-lg sm:text-xl">Filters</h3>
                        <button
                            onClick={() => setIsMobileFiltersOpen(false)}
                            className="p-1.5 sm:p-2 -mr-2 text-gray-500 hover:bg-background/50 rounded-full"
                        >
                            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                        <FilterSidebar initialCategories={initialCategories} />
                    </div>
                    <div className="p-4 sm:p-6 border-t border-gray-100 bg-gray-50">
                        <button
                            onClick={() => setIsMobileFiltersOpen(false)}
                            className="w-full py-2.5 sm:py-3 bg-(--primary) text-white font-bold text-sm sm:text-base rounded-xl shadow-lg hover:bg-(--primary)/90 transition-colors"
                        >
                            Apply Filters
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
