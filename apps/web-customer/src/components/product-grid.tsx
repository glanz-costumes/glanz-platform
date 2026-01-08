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
        <section className="py-12 md:py-20 bg-gray-50">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 md:mb-16 gap-4">
                    <div>
                        <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3 tracking-tight text-gray-900">
                            {title}
                        </h2>
                        {subtitle && <p className="text-gray-600 text-base md:text-lg">{subtitle}</p>}
                    </div>
                    {viewAllHref && (
                        <Link
                            href={viewAllHref}
                            className="group flex items-center gap-2 text-sm md:text-base text-[var(--primary)] font-semibold hover:text-[var(--primary)]/80 transition-all px-6 py-3 rounded-full border-2 border-[var(--primary)] hover:bg-[var(--primary)]/5 whitespace-nowrap"
                        >
                            {viewAllLabel}
                            <svg
                                className="w-5 h-5 transform group-hover:translate-x-1 transition-transform"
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

                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </section>
    );
}
