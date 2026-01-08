"use client";

import Link from "next/link";
import Image from "next/image";
import type { Category } from "@glanz/supabase-client";

interface MobileCategorySectionProps {
    categories: Category[];
}

/**
 * Mobile Category Section - Horizontal Scroll
 * Purpose: Category-based discovery and quick navigation
 */
export function MobileCategorySection({ categories }: MobileCategorySectionProps) {
    if (!categories || categories.length === 0) {
        return null;
    }

    // Take first 4-6 categories for horizontal scroll
    const displayCategories = categories.slice(0, 6);

    return (
        <section className="py-6 px-4 bg-white">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900">Shop by Category</h2>
                <Link
                    href="/categories"
                    className="text-sm text-gray-600 hover:text-[var(--primary)] transition-colors font-medium"
                >
                    View All &gt;
                </Link>
            </div>

            <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
                {displayCategories.map((category) => {
                    // Get min price from category (placeholder - would need to fetch actual min price)
                    const priceAnchor = "₹999"; // Placeholder

                    return (
                        <Link
                            key={category.id}
                            href={`/categories${category.slug ? `/${category.slug}` : `?id=${category.id}`}`}
                            className="flex-shrink-0 w-[140px]"
                        >
                            <div className="bg-gray-50 rounded-xl overflow-hidden border border-gray-100">
                                {/* Category Image - 1:1 ratio */}
                                <div className="relative aspect-square w-full bg-gray-100">
                                    <Image
                                        src={category.image_url || "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop"}
                                        alt={category.name}
                                        fill
                                        className="object-cover"
                                        sizes="140px"
                                    />
                                </div>
                                {/* Category Info */}
                                <div className="p-3">
                                    <h3 className="font-medium text-sm text-gray-900 mb-1 line-clamp-1">
                                        {category.name}
                                    </h3>
                                    <p className="text-xs text-gray-500 font-medium">{priceAnchor}</p>
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>

            <style jsx>{`
                .scrollbar-hide {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
        </section>
    );
}
