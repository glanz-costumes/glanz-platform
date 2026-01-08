"use client";

import { useRef } from "react";
import Link from "next/link";
import { Product, ProductCard } from "@/components/product-card";

interface ProductCarouselProps {
    title: string;
    products: Product[];
    viewAllLink?: string;
}

export function ProductCarousel({ title, products, viewAllLink }: ProductCarouselProps) {
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: "left" | "right") => {
        const container = scrollContainerRef.current;
        if (!container) return;

        const scrollAmount = 300; // Approx one card width
        const targetScroll =
            direction === "left" ? container.scrollLeft - scrollAmount : container.scrollLeft + scrollAmount;

        container.scrollTo({
            left: targetScroll,
            behavior: "smooth",
        });
    };

    return (
        <div className="space-y-6 relative">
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

            <div className="relative group">
                {/* Left Arrow (Desktop Only) */}
                <button
                    onClick={() => scroll("left")}
                    className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -ml-4 z-20 w-12 h-12 bg-white border border-gray-200 shadow-lg rounded-full items-center justify-center text-gray-600 hover:text-[var(--primary)] hover:border-[var(--primary)] transition-all opacity-0 group-hover:opacity-100 disabled:opacity-0"
                    aria-label="Scroll left"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>

                {/* Scroll Container */}
                <div
                    ref={scrollContainerRef}
                    className="flex overflow-x-auto pb-6 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-hide gap-4 md:gap-6 snap-x snap-mandatory scroll-smooth"
                >
                    {products.map((product) => (
                        <div key={product.id} className="w-[160px] md:w-[220px] flex-shrink-0 snap-start">
                            <ProductCard product={product} />
                        </div>
                    ))}
                </div>

                {/* Right Arrow (Desktop Only) */}
                <button
                    onClick={() => scroll("right")}
                    className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 -mr-4 z-20 w-12 h-12 bg-white border border-gray-200 shadow-lg rounded-full items-center justify-center text-gray-600 hover:text-[var(--primary)] hover:border-[var(--primary)] transition-all opacity-0 group-hover:opacity-100 disabled:opacity-0"
                    aria-label="Scroll right"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
