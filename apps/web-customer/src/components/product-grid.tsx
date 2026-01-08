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

export function ProductGrid({ title, subtitle, products, viewAllHref, viewAllLabel = "All Products" }: ProductGridProps) {
    return (
        <section className="py-6 md:py-24 bg-white">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-end mb-10 md:mb-16 gap-4">
                    <div>
                        <h2 className="text-2xl md:text-4xl font-bold mb-2 md:mb-4 tracking-tight text-gray-900">
                            {title}
                        </h2>
                        {subtitle && <p className="text-gray-500 text-sm md:text-lg">{subtitle}</p>}
                    </div>
                    {viewAllHref && (
                        <Link
                            href={viewAllHref}
                            className="group flex items-center gap-2 text-sm md:text-base text-[var(--primary)] font-semibold hover:text-blue-700 transition-all px-4 py-2 md:px-6 md:py-3 rounded-full bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 whitespace-nowrap"
                        >
                            {viewAllLabel}
                            <svg
                                className="w-4 h-4 transform group-hover:translate-x-1 transition-transform"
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

                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </section>
    );
}
