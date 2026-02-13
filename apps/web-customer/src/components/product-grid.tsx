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

export function ProductGrid({ title, subtitle, products, viewAllHref }: ProductGridProps) {
    if (!products || products.length === 0) {
        return null;
    }

    return (
        <section className="py-2 sm:py-4 overflow-hidden">
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <div>
                        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-playfair-custom">
                            {title}
                        </h2>
                        {subtitle && <p className="text-gray-500 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] mt-2">{subtitle}</p>}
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
