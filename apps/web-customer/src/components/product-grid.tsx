"use client";

import Link from "next/link";
import { Product, ProductCard } from "./product-card";

interface ProductGridProps {
    title: string;
    subtitle?: string;
    products: Product[];
    viewAllHref?: string;
    isPromotion?: boolean; // Pass to ProductCard for discount badges
}

export function ProductGrid({ title, subtitle, products, viewAllHref, isPromotion = false }: ProductGridProps) {
    if (!products || products.length === 0) {
        return null;
    }

    return (
        <section className="py-4 sm:py-6">
            <div className="container mx-auto px-3 sm:px-6">
                <div className="flex flex-row justify-between items-center gap-2 mb-3 sm:mb-5">
                    <div>
                        <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
                            {title}
                        </h2>
                        {subtitle && <p className="text-gray-500 text-xs sm:text-sm mt-0.5">{subtitle}</p>}
                    </div>
                    {viewAllHref && (
                        <Link
                            href={viewAllHref}
                            className="group flex items-center gap-1.5 font-semibold text-xs sm:text-sm text-primary whitespace-nowrap shrink-0 hover:underline"
                        >
                            See All
                            <svg
                                className="w-4 h-4 transition-transform group-hover:translate-x-1"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M17 8l4 4m0 0l-4 4m4-4H3"
                                />
                            </svg>
                        </Link>
                    )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} isPromotion={isPromotion} />
                    ))}
                </div>
            </div>
        </section>
    );
}
