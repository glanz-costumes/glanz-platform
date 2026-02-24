"use client";

import { useEffect, useState } from "react";
import { ProductGrid } from "@/components/product-grid";
import { formatProductsForListing } from "@/lib/product-utils";
import { Product } from "@/components/product-card";
import { fetchWithRetry } from "@/lib/http";


const STORAGE_KEY = "recently_viewed_products";

export function RecentlyViewedSection() {
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function loadProducts() {
            try {
                const stored = localStorage.getItem(STORAGE_KEY);
                if (!stored) {
                    setIsLoading(false);
                    return;
                }

                const recentlyViewed: Product[] = JSON.parse(stored);
                
                // Extract slugs (handle color query params)
                const slugs = recentlyViewed.map(p => p.slug);
                
                // Fetch products from database using API
                const response = await fetchWithRetry(`/api/products?slugs=${encodeURIComponent(JSON.stringify(slugs))}`);

                if (!response.ok) {
                    setIsLoading(false);
                    return;
                }

                const result = await response.json();
                const rawProducts = result.products || [];
                
                // Format products using the same utility as other sections
                const formattedProducts = formatProductsForListing(rawProducts);
                
                // Maintain order from localStorage and handle color-specific slugs
                const productsMap = new Map(formattedProducts.map((p: Product) => {
                    const baseSlug = p.slug.split('?')[0];
                    return [baseSlug, p];
                }));
                
                const orderedProducts = slugs
                    .map(slug => {
                        const baseSlug = slug.split('?')[0];
                        const product = productsMap.get(baseSlug);
                        if (product) {
                            // Preserve the original slug if it had color query
                            return { ...product, slug };
                        }
                        return null;
                    })
                    .filter((p): p is Product => p !== null);
                
                setProducts(orderedProducts);
            } catch (error) {
                console.error("Failed to load recently viewed products:", error);
            } finally {
                setIsLoading(false);
            }
        }

        loadProducts();
    }, []);

    if (isLoading) {
        return null; // Don't show skeleton, just hide until loaded
    }

    if (products.length === 0) {
        return null;
    }

    return (
        <section className="py-4 sm:py-6 bg-gradient-to-b from-white to-gray-50/50">
            <ProductGrid
                title="Recently Viewed"
                subtitle="Continue Your Shopping Journey"
                products={products}
            />
        </section>
    );
}
