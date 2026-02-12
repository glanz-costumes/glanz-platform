"use client";

import { useState, useEffect, useRef, use } from "react";
import dynamic from "next/dynamic";
import { FilterChips } from "@/components/product/FilterChips";
import { useFilterStore, type SortOption } from "@/stores/use-filter-store";
import { useProductFilters } from "@/hooks/use-product-filters";
import { type Category } from "@glanz/supabase-client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ProductGridSkeleton } from "@/components/product/product-skeleton";
import { 
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Filter } from "lucide-react";

// Lazy load heavy components
const ProductCard = dynamic(() => import("@/components/product-card").then(mod => mod.ProductCard), {
    loading: () => <div className="aspect-[3/4] bg-gray-50 animate-pulse rounded-xl" />
});

const FilterSidebar = dynamic(() => import("@/components/product/filter-sidebar").then(mod => mod.FilterSidebar), {
    loading: () => <div className="w-full h-80 bg-gray-50 animate-pulse rounded-xl" />
});

const PRODUCTS_PER_PAGE = 20;

interface ProductListingProps {
    productsPromise: Promise<{ products: any[]; totalCount: number | null; nextCursor: string | null }>;
    categoriesPromise: Promise<{ data: Category[] | null }>;
    isFallback?: boolean;
}

export function ProductListing({
    productsPromise,
    categoriesPromise,
    isFallback = false,
}: ProductListingProps) {
    const initialDataResolved = use(productsPromise);
    const initialCategoriesResolved = use(categoriesPromise);
    
    const initialProducts = initialDataResolved.products;
    const initialTotalCount = initialDataResolved.totalCount;
    const initialNextCursor = initialDataResolved.nextCursor;
    const initialCategories = initialCategoriesResolved.data || [];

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
                selectedCategories.forEach((slug: string) => params.append("category", slug));
            }
            if (selectedGenders.length > 0) {
                selectedGenders.forEach((g: string) => params.append("gender", g));
            }
            if (selectedAgeGroups.length > 0) {
                selectedAgeGroups.forEach((a: string) => params.append("age_group", a));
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
        getNextPageParam: (lastPage: any) => lastPage.nextCursor || undefined,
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

    const queryProducts = data?.pages.flatMap((page: any) => page.products) || [];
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
                    <div className="sticky top-[108px] lg:static z-30 bg-white lg:bg-transparent rounded-b-xl lg:rounded-none lg:border-none border-b border-gray-100 lg:p-0 p-2 mb-4 flex items-center justify-between gap-3 shadow-sm lg:shadow-none -mx-3 px-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
                        <div className="flex items-center gap-2 flex-1">
                            {/* Mobile Filter Toggle */}
                            <Button
                                variant="outline"
                                onClick={() => setIsMobileFiltersOpen(true)}
                                className="lg:hidden flex-1 flex items-center gap-2 h-11 bg-gray-50 border-gray-100 text-xs font-black tracking-widest text-gray-900 rounded-xl"
                            >
                                <Filter size={14} className="text-primary" />
                                FILTER
                            </Button>
                            
                            <span className="text-gray-400 text-[10px] hidden sm:block font-bold uppercase tracking-widest">
                                {totalCount} Items
                            </span>
                        </div>

                        {/* Sort Dropdown */}
                        <div className="flex items-center gap-2 flex-1 lg:flex-none">
                            <Select
                                value={sortOption}
                                onValueChange={(value) => setSortOption(value as SortOption)}
                            >
                                <SelectTrigger className="w-full lg:w-48 h-11 bg-gray-50 border-gray-100 text-xs font-black tracking-widest text-gray-900 rounded-xl focus:ring-0 focus:ring-offset-0">
                                    <SelectValue placeholder="SORT BY" />
                                </SelectTrigger>
                                <SelectContent align="end" className="rounded-xl border-gray-100">
                                    <SelectItem value="newest" className="text-xs font-bold py-3 uppercase tracking-wider">Newest Arrivals</SelectItem>
                                    <SelectItem value="price_asc" className="text-xs font-bold py-3 uppercase tracking-wider">Price: Low to High</SelectItem>
                                    <SelectItem value="price_desc" className="text-xs font-bold py-3 uppercase tracking-wider">Price: High to Low</SelectItem>
                                    <SelectItem value="popularity" className="text-xs font-bold py-3 uppercase tracking-wider">Most Popular</SelectItem>
                                    <SelectItem value="most_viewed" className="text-xs font-bold py-3 uppercase tracking-wider">Trending Now</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    
                    {/* Active Filter Chips */}
                    <FilterChips categories={initialCategories} />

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
                                className="inline-flex items-center px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5"
                            >
                                Clear all filters
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
