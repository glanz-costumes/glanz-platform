"use client";

import React, { useState, useEffect, useRef, use } from "react";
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
    productsPromise: Promise<{ products: any[]; totalCount: number | null; nextCursor: string | null; isFallback?: boolean }>;
    categoriesPromise: Promise<{ data: Category[] | null }>;
    isFallback?: boolean;
    title?: string;
    subtitle?: string;
    showHeading?: boolean;
    initialSelectedCategories?: Category[];
}

export function ProductListing({
    productsPromise,
    categoriesPromise,
    isFallback: initialIsFallback = false,
    title = "All Products",
    subtitle = "Discover our premium collection of fashion and accessories.",
    showHeading = true,
    initialSelectedCategories = [],
}: ProductListingProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const initialDataResolved = use(productsPromise);
    const initialCategoriesResolved = use(categoriesPromise);
    
    const initialProducts = initialDataResolved.products;
    const initialTotalCount = initialDataResolved.totalCount;
    const initialNextCursor = initialDataResolved.nextCursor;
    const initialIsFallbackResolved = initialDataResolved.isFallback ?? initialIsFallback;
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

    // Sync initial categories if provided (useful for category-specific pages)
    useEffect(() => {
        if (initialSelectedCategories.length > 0 && isHydratedRef.current) {
            const currentSelected = useFilterStore.getState().selectedCategories;
            const initialSlugs = initialSelectedCategories.map(c => c.slug);
            
            // Only set if different to avoid infinite loops or unnecessary updates
            if (JSON.stringify(currentSelected) !== JSON.stringify(initialSlugs)) {
                useFilterStore.getState().setCategories(initialSlugs);
            }
        }
    }, [initialSelectedCategories, isHydratedRef]);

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
    
    const products = initialIsFallbackResolved && deduplicatedQueryProducts.length === 0 ? initialProducts : deduplicatedQueryProducts;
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


            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header - Centered with Back Button */}
                {showHeading && (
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
                )}

                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 pb-4 sm:pb-6 lg:pb-8">
                    {/* Sidebar - Desktop */}
                    <aside className="hidden lg:block w-72 shrink-0">
                        <FilterSidebar initialCategories={initialCategories} />
                    </aside>

                    {/* Product Grid */}
                    <div className="flex-1 min-w-0">
                        {/* Status bar */}
                        <div className="flex items-center justify-between mb-4 sm:mb-6">
                            <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto no-scrollbar py-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="lg:hidden rounded-full font-bold text-[10px] sm:text-xs"
                                    onClick={() => setIsMobileFiltersOpen(true)}
                                >
                                    <Filter size={14} className="mr-1 sm:mr-2" />
                                    Filters
                                    {(() => {
                                        const count = 
                                            selectedCategories.length + 
                                            selectedGenders.length + 
                                            selectedAgeGroups.length + 
                                            (priceRange[0] > 0 || priceRange[1] < 10000 ? 1 : 0) +
                                            (searchQuery ? 1 : 0) +
                                            (includeOutOfStock ? 1 : 0) +
                                            (showDeals ? 1 : 0);
                                        return count > 0 && (
                                            <span className="ml-1 sm:ml-2 bg-primary text-white w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-[8px] sm:text-[10px]">
                                                {count}
                                            </span>
                                        );
                                    })()}
                                </Button>
                                <div className="hidden lg:block">
                                    <FilterChips categories={initialCategories} />
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest hidden sm:inline">
                                    Sort By
                                </span>
                                <Select value={sortOption} onValueChange={async (value) => {
                                    setSortOption(value as SortOption);
                                    await refetchProducts();
                                }}>
                                    <SelectTrigger className="w-[120px] sm:w-[160px] h-8 sm:h-10 text-[10px] sm:text-xs font-bold rounded-full border-gray-200">
                                        <SelectValue placeholder="Sort by" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="newest" className="text-[10px] sm:text-xs font-bold">Newest Arrivals</SelectItem>
                                        <SelectItem value="price_asc" className="text-[10px] sm:text-xs font-bold">Price: Low to High</SelectItem>
                                        <SelectItem value="price_desc" className="text-[10px] sm:text-xs font-bold">Price: High to Low</SelectItem>
                                        <SelectItem value="popularity" className="text-[10px] sm:text-xs font-bold">Popularity</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Force a fresh grid start on category change to avoid stale data */}
                        <div key={selectedCategories.join('-')}>
                            {isLoading ? (
                                <ProductGridSkeleton count={8} />
                            ) : isError ? (
                                <div className="text-center py-12 md:py-20 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-100">
                                    <p className="text-gray-500 font-bold mb-4">Something went wrong while loading products.</p>
                                    <Button onClick={() => refetch()} variant="default" className="rounded-full px-8">Try Again</Button>
                                </div>
                            ) : (
                                <>
                                    {initialIsFallbackResolved && (
                                        <div className="mb-8 flex flex-col gap-2">
                                            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-playfair-custom">
                                                Recommended for You
                                            </h2>
                                            <p className="text-gray-500 text-sm sm:text-base">
                                                Since this category is currently empty, you might like these items
                                            </p>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                                        {data?.pages.map((page, i) => (
                                            <React.Fragment key={i}>
                                                {page.products.map((product: any) => (
                                                    <ProductCard key={product.id} product={product} />
                                                ))}
                                            </React.Fragment>
                                        )) || initialProducts.map((product: any) => (
                                            <ProductCard key={product.id} product={product} />
                                        ))}
                                    </div>
                                    
                                    {/* Load more sentinel */}
                                    {hasNextPage && (
                                        <div ref={sentinelRef} className="py-12 sm:py-20 flex justify-center">
                                            {isFetchingNextPage ? (
                                                <div className="flex flex-col items-center gap-4">
                                                    <div className="w-8 h-8 sm:w-10 sm:h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                                                    <span className="text-[10px] sm:text-xs font-black text-primary uppercase tracking-[0.2em]">Loading more...</span>
                                                </div>
                                            ) : (
                                                <div className="w-2 h-2 bg-gray-100 rounded-full"></div>
                                            )}
                                        </div>
                                    )}

                                    {!hasNextPage && (data?.pages[0]?.products?.length ?? initialProducts.length) > 0 && (
                                        <div className="py-12 sm:py-20 text-center">
                                            <div className="inline-flex items-center gap-3 px-6 py-3 bg-gray-50 rounded-full border border-gray-100">
                                                <div className="w-1 h-1 bg-gray-300 rounded-full" />
                                                <span className="text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest">
                                                    You've reached the end
                                                </span>
                                                <div className="w-1 h-1 bg-gray-300 rounded-full" />
                                            </div>
                                        </div>
                                    )}

                                    {(data?.pages[0]?.products?.length ?? initialProducts.length) === 0 && (
                                        <div className="text-center py-12 md:py-32 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-100">
                                            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                                <Filter className="text-gray-300" size={32} />
                                            </div>
                                            <h3 className="text-lg sm:text-xl font-black text-gray-900 mb-2 uppercase tracking-tight">No products found</h3>
                                            <p className="text-gray-500 text-xs sm:text-sm font-medium mb-8 max-w-xs mx-auto">Try adjusting your filters or search terms to find what you're looking for.</p>
                                            <Button 
                                                onClick={() => {
                                                    useFilterStore.getState().resetFilters();
                                                }} 
                                                variant="outline" 
                                                className="rounded-full px-8 border-gray-200"
                                            >
                                                Clear All Filters
                                            </Button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Filters Drawer */}
            <Dialog open={isMobileFiltersOpen} onOpenChange={setIsMobileFiltersOpen}>
                <DialogContent 
                    className="max-w-full h-full p-0 flex flex-col gap-0 border-none rounded-none"
                    showCloseButton={false}
                >
                    <DialogHeader className="p-4 border-b border-gray-100 pb-2 flex-shrink-0">
                        <div className="flex items-center gap-4">
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-10 w-10 p-0 rounded-full hover:bg-gray-100"
                                onClick={() => setIsMobileFiltersOpen(false)}
                            >
                                <ArrowLeft size={24} />
                            </Button>
                            <DialogTitle className="text-xl font-black tracking-tight uppercase">Filters</DialogTitle>
                        </div>
                    </DialogHeader>
                    <div className="flex-1 overflow-y-auto p-4">
                        <FilterSidebar initialCategories={initialCategories} isInDialog={true} />
                    </div>
                    <div className="p-4 bg-white border-t border-gray-100">
                        <Button 
                            className="w-full rounded-2xl h-14 font-black tracking-widest uppercase shadow-lg shadow-primary/20"
                            onClick={() => setIsMobileFiltersOpen(false)}
                        >
                            Show Results
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
