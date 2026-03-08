"use client";

import { useEffect, useState, useRef } from "react";
import { Product, ProductCard } from "@/components/product-card";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useScrollCarousel } from "@/hooks/use-scroll-carousel";

const STORAGE_KEY = "recently_viewed_products";

export function RecentlyViewedCarousel({ excludeSlug }: { excludeSlug?: string }) {
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { scrollContainerRef, canScrollLeft, canScrollRight, scroll } = useScrollCarousel({
        deps: [products],
    });

    useEffect(() => {
        const loadAndValidate = async () => {
            try {
                const stored = localStorage.getItem(STORAGE_KEY);
                if (!stored) {
                    setIsLoading(false);
                    return;
                }

                let recentlyViewed: Product[] = JSON.parse(stored);
                // Basic cleanup
                recentlyViewed = recentlyViewed.filter(p => p.image && !p.image.includes("unsplash.com"));

                if (excludeSlug) {
                    recentlyViewed = recentlyViewed.filter((p) => p.slug !== excludeSlug);
                }

                if (recentlyViewed.length === 0) {
                    setProducts([]);
                    setIsLoading(false);
                    return;
                }

                // Initial set for quick display
                setProducts(recentlyViewed);

                // Background validation
                const productIds = recentlyViewed.map(p => String(p.productId || p.id));
                const response = await fetch("/api/products/validate", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ids: productIds }),
                });

                if (response.ok) {
                    const { products: validationMap } = await response.json();
                    const validatedProducts = recentlyViewed.filter(p => {
                        const validation = validationMap[String(p.productId || p.id)];
                        return validation?.isValid;
                    });

                    // Only update if something was removed
                    if (validatedProducts.length !== recentlyViewed.length) {
                        setProducts(validatedProducts);
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(validatedProducts));
                    }
                }
            } catch (error) {
                console.error("Failed to load and validate recently viewed products:", error);
            } finally {
                setIsLoading(false);
            }
        };

        loadAndValidate();
    }, [excludeSlug]);

    if (isLoading) {
        return (
            <div className="space-y-4 md:space-y-6 relative">
                <div className="flex items-center justify-between px-1">
                    <h2 className="text-lg md:text-xl font-bold text-gray-900">Recently Viewed</h2>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide">
                    {[1, 2, 3, 4].map((i) => (
                        <Card key={i} className="w-[160px] md:w-[220px] shrink-0">
                            <Skeleton className="w-full h-full rounded-lg" />
                        </Card>
                    ))}
                </div>
            </div>
        );
    }

    if (products.length === 0) {
        return null;
    }

    return (
        <div className="space-y-3 md:space-y-4 relative">
            <div className="flex items-center justify-between px-1">
                <h2 className="text-lg md:text-xl font-bold text-gray-900">Recently Viewed</h2>
            </div>

            <div className="relative group">
                {/* Left Arrow (Desktop Only) */}
                {canScrollLeft && (
                    <button
                        onClick={() => scroll("left")}
                        className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -ml-4 z-20 w-12 h-12 bg-white border border-gray-200 shadow-lg rounded-full items-center justify-center text-gray-600 hover:text-primary hover:border-primary transition-all opacity-0 group-hover:opacity-100"
                        aria-label="Scroll left"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                )}

                {/* Scroll Container */}
                <div
                    ref={scrollContainerRef}
                    className="flex overflow-x-auto pb-2 md:pb-3 scrollbar-hide hide-scrollbar gap-4 md:gap-6 snap-x snap-mandatory scroll-smooth"
                >
                    {products.map((product) => (
                        <div key={product.id} className="w-[160px] md:w-[220px] shrink-0 snap-start">
                            <ProductCard product={product} />
                        </div>
                    ))}
                </div>

                {/* Right Arrow (Desktop Only) */}
                {canScrollRight && (
                    <button
                        onClick={() => scroll("right")}
                        className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 -mr-4 z-20 w-12 h-12 bg-white border border-gray-200 shadow-lg rounded-full items-center justify-center text-gray-600 hover:text-primary hover:border-primary transition-all opacity-0 group-hover:opacity-100"
                        aria-label="Scroll right"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                )}
            </div>
        </div>
    );
}
