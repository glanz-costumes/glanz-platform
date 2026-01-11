"use client";

import Link from "next/link";
import { Product, ProductCard } from "./product-card";

interface ProductGridProps {
    title: string;
    subtitle?: string;
    products: Product[];
    viewAllHref?: string;
    viewAllLabel?: string;
}

export function ProductGrid({ title, subtitle, products, viewAllHref, viewAllLabel = "View All" }: ProductGridProps) {
    if (!products || products.length === 0) {
        return null;
    }

    return (
        <section className="py-6 sm:py-8 md:py-12 lg:py-20 bg-gray-50">
            <div className="px-3 sm:px-4 md:px-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 md:mb-8 lg:mb-12 gap-2 sm:gap-4">
                    <div>
                        <h2 className="text-lg sm:text-xl md:text-2xl lg:text-4xl font-bold mb-1 sm:mb-2 tracking-tight text-gray-900">
                            {title}
                        </h2>
                        {subtitle && <p className="text-gray-600 text-xs sm:text-sm md:text-base">{subtitle}</p>}
                    </div>
                    {viewAllHref && (
                        <Link
                            href={viewAllHref}
                            className="group flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm md:text-base text-[var(--primary)] font-semibold hover:text-[var(--primary)]/80 transition-all px-3 sm:px-4 md:px-6 py-1.5 sm:py-2 md:py-3 rounded-full border-2 border-[var(--primary)] hover:bg-[var(--primary)]/5 whitespace-nowrap"
                        >
                            {viewAllLabel}
                            <svg
                                className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 transform group-hover:translate-x-1 transition-transform"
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

                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3 md:gap-4 lg:gap-6">
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </section>
    );
}
