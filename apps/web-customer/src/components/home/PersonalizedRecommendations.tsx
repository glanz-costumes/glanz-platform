"use client";

import { useEffect, useState } from "react";
import { Product, ProductCard } from "@/components/product-card";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getRelatedProducts } from "@/services/products";
import { createBrowserClient } from "@glanz/supabase-client";

const STORAGE_KEY = "recently_viewed_products";

export function PersonalizedRecommendations() {
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchPersonalized = async () => {
            try {
                const stored = localStorage.getItem(STORAGE_KEY);
                if (!stored) {
                    setIsLoading(false);
                    return;
                }

                const recentlyViewed: Product[] = JSON.parse(stored);
                if (recentlyViewed.length === 0) {
                    setIsLoading(false);
                    return;
                }

                // Get categories from recently viewed
                const categories = Array.from(new Set(recentlyViewed.map(p => p.category).filter(Boolean)));
                
                if (categories.length === 0) {
                    setIsLoading(false);
                    return;
                }

                const supabase = createBrowserClient();
                // For simplicity, we take the most recent product and get related products
                const mostRecent = recentlyViewed[0];
                
                const related = await getRelatedProducts(supabase, {
                    id: String(mostRecent.id),
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    category_id: (mostRecent as any).category_id,
                }, 8);

                // Map to UI Product type
                const formatted: Product[] = related.map(p => ({
                    id: p.id,
                    name: p.name,
                    price: p.base_price,
                    originalPrice: p.compare_at_price || undefined,
                    image: p.primary_image_url || p.image_urls?.[0] || "",
                    category: p.categories?.name,
                    slug: p.slug,
                    inStock: true, // Simplified
                }));

                setProducts(formatted.filter(p => !recentlyViewed.some(rv => rv.id === p.id)));
            } catch (error) {
                console.error("Error fetching personalized products:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPersonalized();
    }, []);

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="space-y-2">
                            <Skeleton className="aspect-square w-full rounded-xl" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-4 w-1/4" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (products.length === 0) return null;

    return (
        <section className="py-4 sm:py-6 overflow-hidden">
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <div>
                        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-playfair-custom">
                            Picked For You
                        </h2>
                        <p className="text-gray-500 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] mt-2">
                            Based on your browsing history
                        </p>
                    </div>
                </div>
                
                <div className="relative group sm:px-0">
                    <div className="flex overflow-x-auto gap-3 sm:gap-6 pb-4 sm:pb-8 snap-x no-scrollbar">
                        {products.map((product) => (
                            <div key={product.id} className="min-w-[42%] w-[42%] sm:min-w-[240px] sm:w-[240px] lg:min-w-[20%] lg:w-[20%] snap-start">
                                <ProductCard product={product} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
