"use client";

import { useEffect, useState } from "react";
import { Product, ProductCard } from "@/components/product-card";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const STORAGE_KEY = "recently_viewed_products";

export function RecentlyViewedCarousel({ excludeSlug }: { excludeSlug?: string }) {
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                let recentlyViewed: Product[] = JSON.parse(stored);
                // Optionally exclude the current product
                if (excludeSlug) {
                    recentlyViewed = recentlyViewed.filter((p) => p.slug !== excludeSlug);
                }
                setProducts(recentlyViewed);
            }
        } catch (error) {
            console.error("Failed to load recently viewed products:", error);
        } finally {
            setIsLoading(false);
        }
    }, [excludeSlug]);

    if (isLoading) {
        return (
            <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
                {[1, 2, 3, 4].map((i) => (
                    <Card key={i} className="min-w-[200px] aspect-4/5 flex-shrink-0">
                        <Skeleton className="w-full h-full rounded-2xl" />
                    </Card>
                ))}
            </div>
        );
    }

    if (products.length === 0) {
        return null; // Don't show anything if no recently viewed products
    }

    return (
        <section className="py-4 bg-white overflow-hidden">
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-playfair-custom">
                        Recently Viewed
                    </h2>
                    <p className="text-gray-500 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] mt-2">
                        Continue where you left off
                    </p>
                </div>

                <div className="relative group sm:px-0">
                    <div className="flex overflow-x-auto gap-3 sm:gap-6 pb-4 sm:pb-8 snap-x no-scrollbar">
                        {products.map((product) => (
                            <div key={product.slug} className="min-w-[42%] w-[42%] sm:min-w-[240px] sm:w-[240px] lg:min-w-[20%] lg:w-[20%] snap-start">
                                <ProductCard product={product} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
