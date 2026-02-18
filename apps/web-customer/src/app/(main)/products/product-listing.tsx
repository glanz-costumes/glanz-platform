"use client";

import { useState, useEffect, useRef, use } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { FilterChips } from "@/components/product/FilterChips";
import { useFilterStore, type SortOption } from "@/stores/use-filter-store";
import { useProductFilters } from "@/hooks/use-product-filters";
import { type Category } from "@glanz/supabase-client";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { ProductGridSkeleton } from "@/components/product/product-skeleton";
import { 
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Filter, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { queryKeys } from "@/lib/query-keys";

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
    title?: string;
    subtitle?: string;
}

export function ProductListing({
    productsPromise,
    categoriesPromise,
    isFallback = false,
    title = "All Products",
    subtitle = "Discover our premium collection of fashion and accessories.",
}: ProductListingProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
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

    // Helper function to refetch products when filters/sort change
    const refetchProducts = async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
        await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
    };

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
        queryKey: queryKeys.products.list({
            selectedCategories,
            selectedGenders,
            selectedAgeGroups,
            priceRange,
            sortOption,
            includeOutOfStock,
            showDeals,
            searchQuery,
            vendorId,
        }),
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
            // Send price filters - always send if they differ from default (0-10000)
            if (priceRange[0] > 0) {
                params.set("min_price", priceRange[0].toString());
            }
            if (priceRange[1] < 10000) {
                params.set("max_price", priceRange[1].toString());
            }
            if (sortOption !== "newest") {
                params.set("sort", sortOption);
            }
            // Always send include_out_of_stock parameter (default is true)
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
    
    // Deduplicate products by ID to prevent duplicate keys
    const uniqueProductsMap = new Map();
    queryProducts.forEach((product: any) => {
        if (!uniqueProductsMap.has(product.id)) {
            uniqueProductsMap.set(product.id, product);
        }
    });
    const deduplicatedQueryProducts = Array.from(uniqueProductsMap.values());
    
    const products = isFallback && deduplicatedQueryProducts.length === 0 ? initialProducts : deduplicatedQueryProducts;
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
        <>
            {/* Mobile Filter Dialog */}
            <Dialog open={isMobileFiltersOpen} onOpenChange={setIsMobileFiltersOpen}>
                <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] flex flex-col p-0 rounded-2xl">
                    <DialogHeader className="sticky top-0 bg-white z-10 px-6 pt-6 pb-4 border-b border-gray-100 flex-shrink-0">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <DialogTitle className="text-xl font-bold text-gray-900">Filters</DialogTitle>
                                {(() => {
                                    const store = useFilterStore.getState();
                                    const activeCount = 
                                        store.selectedCategories.length +
                                        store.selectedGenders.length +
                                        store.selectedAgeGroups.length +
                                        (store.priceRange[1] < 10000 ? 1 : 0) +
                                        (store.minRating !== null ? 1 : 0) +
                                        (store.includeOutOfStock ? 1 : 0);
                                    return activeCount > 0 ? (
                                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-white text-xs font-bold">
                                            {activeCount}
                                        </span>
                                    ) : null;
                                })()}
                            </div>
                            <button
                                onClick={() => {
                                    useFilterStore.getState().resetFilters();
                                }}
                                className="text-sm text-primary hover:underline font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={(() => {
                                    const store = useFilterStore.getState();
                                    return store.selectedCategories.length === 0 &&
                                        store.selectedGenders.length === 0 &&
                                        store.selectedAgeGroups.length === 0 &&
                                        store.priceRange[1] >= 10000 &&
                                        store.minRating === null &&
                                        !store.includeOutOfStock;
                                })()}
                            >
                                Clear All
                            </button>
                        </div>
                    </DialogHeader>
                    <div className="flex-1 overflow-y-auto px-6 py-4">
                        <FilterSidebar initialCategories={initialCategories} isInDialog={true} />
                    </div>
                    <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 flex gap-3 flex-shrink-0">
                        <Button
                            variant="outline"
                            onClick={() => setIsMobileFiltersOpen(false)}
                            className="flex-1 h-12 border-gray-200 rounded-xl font-semibold"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => setIsMobileFiltersOpen(false)}
                            className="flex-1 h-12 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90"
                        >
                            Apply Filters
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header - Centered with Back Button */}
                <div className="border-b border-gray-100 py-4 lg:py-6 mb-4 lg:mb-6">
                    <div className="grid grid-cols-[3rem_1fr_3rem] items-center">
                        {/* Back Button - Left */}
                        <button
                            onClick={() => {
                                // Check if there's a referrer and it's a different page
                                if (typeof window !== "undefined" && document.referrer) {
                                    const referrerUrl = new URL(document.referrer);
                                    const currentUrl = new URL(window.location.href);
                                    // Only use referrer if it's from the same origin and different path
                                    if (referrerUrl.origin === currentUrl.origin && referrerUrl.pathname !== currentUrl.pathname) {
                                        router.push(referrerUrl.pathname + referrerUrl.search);
                                        return;
                                    }
                                }
                                // Fallback to home page
                                router.push("/");
                            }}
                            className="p-2 hover:bg-gray-100 rounded-xl transition-colors w-fit"
                            aria-label="Go back"
                        >
                            <ArrowLeft size={20} className="text-gray-700" />
                        </button>
                        
                        {/* Centered Heading */}
                        <div className="text-center px-2">
                            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black font-playfair-custom text-gray-900 leading-tight tracking-tight">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="text-gray-500 text-[10px] sm:text-xs md:text-sm lg:text-base font-medium mt-1 sm:mt-2">
                                    {subtitle}
                                </p>
                            )}
                        </div>

                        {/* Spacer for centering */}
                        <div className="w-12" />
                    </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 pb-4 sm:pb-6 lg:pb-8">
                    {/* Sidebar - Desktop */}
                    <aside className="hidden lg:block w-72 shrink-0">
                        <div className="sticky top-24">
                            <FilterSidebar initialCategories={initialCategories} />
                        </div>
                    </aside>

                    {/* Main Content */}
                    <main className="flex-1 min-w-0">
                        {/* Mobile: Filters and Sort Row */}
                        <div className="lg:hidden mb-4 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-gray-50 rounded-xl border border-gray-100">
                            <div className="flex items-center gap-3">
                                {/* Mobile Filter Button */}
                                <Button
                                    variant="outline"
                                    onClick={() => setIsMobileFiltersOpen(true)}
                                    className="flex-1 flex items-center justify-center gap-2 h-11 bg-white border-gray-200 text-xs font-black tracking-widest text-gray-900 rounded-xl hover:bg-gray-50 shadow-sm relative"
                                >
                                    <Filter size={16} className="text-primary" />
                                    FILTER
                                    {(() => {
                                        const store = useFilterStore.getState();
                                        const activeCount = 
                                            store.selectedCategories.length +
                                            store.selectedGenders.length +
                                            store.selectedAgeGroups.length +
                                            (store.priceRange[1] < 10000 ? 1 : 0) +
                                            (store.minRating !== null ? 1 : 0) +
                                            (store.includeOutOfStock ? 1 : 0);
                                        return activeCount > 0 ? (
                                            <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold">
                                                {activeCount}
                                            </span>
                                        ) : null;
                                    })()}
                                </Button>
                                
                                {/* Sort Dropdown */}
                                <Select
                                    value={sortOption}
                                    onValueChange={async (value) => {
                                        setSortOption(value as SortOption);
                                        await refetchProducts();
                                    }}
                                >
                                    <SelectTrigger className="flex-1 h-11 bg-white border-gray-200 text-xs font-black tracking-widest text-gray-900 rounded-xl focus:ring-2 focus:ring-primary/20 focus:ring-offset-0 shadow-sm">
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


                        {/* Desktop Toolbar */}
                        <div className="hidden lg:flex items-center justify-between gap-4 mb-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
                            <div className="flex items-center gap-4">
                                <span className="text-gray-600 text-sm font-semibold">
                                    {totalCount} {totalCount === 1 ? 'Product' : 'Products'}
                                </span>
                                {(selectedCategories.length > 0 || selectedGenders.length > 0 || selectedAgeGroups.length > 0) && (
                                    <>
                                        <span className="text-gray-400 text-xs">•</span>
                                        <button
                                            onClick={async () => {
                                                useFilterStore.getState().resetFilters();
                                                await refetchProducts();
                                            }}
                                            className="text-xs text-primary hover:underline font-medium"
                                        >
                                            Clear filters
                                        </button>
                                    </>
                                )}
                            </div>
                            <Select
                                value={sortOption}
                                onValueChange={async (value) => {
                                    setSortOption(value as SortOption);
                                    await refetchProducts();
                                }}
                            >
                                <SelectTrigger className="w-56 h-11 bg-white border-gray-200 text-xs font-black tracking-widest text-gray-900 rounded-xl focus:ring-2 focus:ring-primary/20 focus:ring-offset-0 shadow-sm">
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
                        
                        {/* Active Filter Chips */}
                        <div className="mb-6">
                            <FilterChips categories={initialCategories} />
                        </div>

                        {/* Product Grid */}
                        {isFallback && (
                            <div className="mb-8 flex flex-col gap-2">
                                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-playfair-custom">
                                    Recommended for You
                                </h2>
                                <p className="text-gray-500 text-sm sm:text-base">
                                    Since this category is currently empty, you might like these items
                                </p>
                            </div>
                        )}
                        
                        {isLoading ? (
                            <ProductGridSkeleton count={8} />
                        ) : products.length > 0 ? (
                            <>
                                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6">
                                    {products.map((product) => (
                                        <ProductCard key={product.id} product={product} />
                                    ))}
                                </div>

                                {/* Sentinel element for infinite scroll */}
                                <div ref={sentinelRef} className="h-8 mt-6" />

                                {/* Loading more indicator */}
                                {isFetchingNextPage && (
                                    <div className="mt-6">
                                        <ProductGridSkeleton count={4} />
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="text-center py-16 sm:py-20 px-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-6">
                                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                                <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">No products found</h3>
                                <p className="text-gray-500 mb-8 max-w-md mx-auto text-sm sm:text-base">
                                    We couldn&apos;t find any products matching your current filters. Try adjusting your selection or clearing all filters.
                                </p>
                                <button
                                    onClick={() => {
                                        useFilterStore.getState().resetFilters();
                                        useFilterStore.getState().setSearchQuery("");
                                    }}
                                    className="inline-flex items-center px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5 text-sm sm:text-base"
                                >
                                    Clear all filters
                                </button>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </>
    );
}
