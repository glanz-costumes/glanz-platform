"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ProductCard, Product } from "@/components/product-card";
import { FilterSidebar } from "@/components/product/filter-sidebar";
import { useFilterStore, SortOption } from "@/stores/use-filter-store";
import { useProductFilters } from "@/hooks/use-product-filters";
import { Category } from "@glanz/supabase-client";

const PRODUCTS_PER_PAGE = 16;

interface ProductListingProps {
    products: Product[];
    totalCount?: number;
    initialCategories: Category[];
}

export function ProductListing({
    products: initialProducts,
    totalCount: initialTotalCount,
    initialCategories,
}: ProductListingProps) {
    const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
    const [products, setProducts] = useState<Product[]>(initialProducts);
    const [totalCount, setTotalCount] = useState(initialTotalCount || initialProducts.length);
    const [isLoading, setIsLoading] = useState(false);

    // Infinite scroll state
    const [page, setPage] = useState(0);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState((initialTotalCount || 0) > initialProducts.length);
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

    // Create a stable filter key for dependency comparison
    const filterKey = JSON.stringify({
        categories: selectedCategories,
        genders: selectedGenders,
        ageGroups: selectedAgeGroups,
        priceRange,
        sortOption,
        includeOutOfStock,
        showDeals,
        searchQuery,
        vendorId,
    });

    // Track the previous filterKey to avoid duplicate fetches
    const prevFilterKeyRef = useRef<string | null>(null);
    // Track if we've seen the first filter change after hydration
    const hasSeenFirstChangeRef = useRef(false);

    // Build URL params for API calls
    const buildParams = useCallback(
        (offset: number) => {
            const params = new URLSearchParams();
            params.set("limit", PRODUCTS_PER_PAGE.toString());
            params.set("offset", offset.toString());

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
            return params;
        },
        [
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
    );

    // Load more products (for infinite scroll)
    const loadMore = useCallback(async () => {
        if (isLoadingMore || !hasMore) return;

        setIsLoadingMore(true);
        const nextPage = page + 1;
        const offset = nextPage * PRODUCTS_PER_PAGE;

        try {
            const params = buildParams(offset);
            const response = await fetch(`/api/products?${params.toString()}`);
            const data = await response.json();

            if (data.products && data.products.length > 0) {
                setProducts((prev) => [...prev, ...data.products]);
                setPage(nextPage);
                setHasMore(offset + data.products.length < (data.totalCount || 0));
            } else {
                setHasMore(false);
            }
        } catch (error) {
            console.error("Error loading more products:", error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [page, hasMore, isLoadingMore, buildParams]);

    // Intersection Observer for infinite scroll
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !isLoadingMore && !isLoading) {
                    loadMore();
                }
            },
            { rootMargin: "200px" },
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore, hasMore, isLoadingMore, isLoading]);

    // Fetch products from API when filters change (resets to page 0)
    useEffect(() => {
        // Skip if filterKey hasn't actually changed (prevents duplicate fetches)
        if (prevFilterKeyRef.current === filterKey) {
            return;
        }

        // Skip fetching until URL has been synced to store (hydration complete)
        // This prevents the flash where SSR data is replaced by a fetch
        if (!isHydratedRef.current) {
            prevFilterKeyRef.current = filterKey;
            return;
        }

        // Skip the first change after hydration (that's the URL sync updating the store)
        if (!hasSeenFirstChangeRef.current) {
            hasSeenFirstChangeRef.current = true;
            prevFilterKeyRef.current = filterKey;
            return;
        }

        // Update the previous key
        prevFilterKeyRef.current = filterKey;

        // Always fetch from API when filters change (don't use stale initialProducts)
        const controller = new AbortController();

        const fetchData = async () => {
            setIsLoading(true);
            // Reset pagination on filter change
            setPage(0);

            try {
                const params = buildParams(0);
                const response = await fetch(`/api/products?${params.toString()}`, {
                    signal: controller.signal,
                });
                const data = await response.json();

                if (data.products) {
                    setProducts(data.products);
                    setTotalCount(data.totalCount || data.products.length);
                    setHasMore(data.products.length < (data.totalCount || 0));
                }
            } catch (error) {
                if ((error as Error).name !== "AbortError") {
                    console.error("Error fetching products:", error);
                }
            } finally {
                setIsLoading(false);
            }
        };

        const debounce = setTimeout(fetchData, 100);

        return () => {
            clearTimeout(debounce);
            controller.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterKey]);

    return (
        <div className="container mx-auto px-3 sm:px-6 py-3 sm:py-4 relative">
            {/* Loading Overlay */}
            {isLoading && (
                <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-(--primary) border-t-transparent rounded-full animate-spin"></div>
                </div>
            )}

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
                    {isLoading ? (
                        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 md:gap-6">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="animate-pulse">
                                    <div className="aspect-3/4 bg-gray-200 rounded-xl sm:rounded-2xl mb-2 sm:mb-4"></div>
                                    <div className="h-3 sm:h-4 bg-gray-200 rounded w-1/3 mb-1.5 sm:mb-2"></div>
                                    <div className="h-3 sm:h-4 bg-gray-200 rounded w-2/3 mb-1.5 sm:mb-2"></div>
                                    <div className="h-3 sm:h-4 bg-gray-200 rounded w-1/4"></div>
                                </div>
                            ))}
                        </div>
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
                            {isLoadingMore && (
                                <div className="flex justify-center py-6 sm:py-8">
                                    <div className="w-6 h-6 sm:w-8 sm:h-8 border-4 border-(--primary) border-t-transparent rounded-full animate-spin"></div>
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
