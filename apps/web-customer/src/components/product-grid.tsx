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
            <div className="container mx-auto px-4 sm:px-6">
                <div className="flex flex-row justify-between items-center gap-2 mb-4 sm:mb-6 md:mb-8 lg:mb-12">
                    <div>
                        <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-1 sm:mb-2 text-gray-900">
                            {title}
                        </h2>
                        {subtitle && <p className="text-gray-600 text-xs sm:text-sm md:text-base">{subtitle}</p>}
                    </div>
                    {viewAllHref && (
                        <Link
                            href={viewAllHref}
                            className="group flex items-center gap-1.5 sm:gap-2 font-bold text-xs sm:text-sm md:text-base text-(--primary) whitespace-nowrap shrink-0"
                        >
                            See All
                            <svg
                                className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1"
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
