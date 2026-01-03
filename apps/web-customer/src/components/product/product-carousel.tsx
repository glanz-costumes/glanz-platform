"use client";

import Link from "next/link";
import { Product, ProductCard } from "@/components/product-card";

interface ProductCarouselProps {
    title: string;
    products: Product[];
    viewAllLink?: string;
}

export function ProductCarousel({ title, products, viewAllLink }: ProductCarouselProps) {
    // Duplicate products to ensure there is enough content to scroll/swipe
    // especially on larger mobile screens or tablets
    const displayProducts = [...products, ...products, ...products];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between px-1">
                <h2 className="text-xl md:text-2xl font-bold text-gray-900">{title}</h2>
                {viewAllLink && (
                    <Link
                        href={viewAllLink}
                        className="text-sm font-semibold text-[var(--primary)] hover:text-[var(--primary)]/80 transition-colors"
                    >
                        View All
                    </Link>
                )}
            </div>

            {/* Manual Swipe Container */}
            <div className="flex overflow-x-auto pb-6 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-hide gap-4 md:gap-6 snap-x snap-mandatory">
                {displayProducts.map((product, index) => (
                    <div key={`${product.id}-${index}`} className="w-[160px] md:w-[220px] flex-shrink-0 snap-start">
                        <ProductCard product={product} />
                    </div>
                ))}
            </div>
        </div>
    );
}
