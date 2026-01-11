"use client";

import Link from "next/link";
import type { Category } from "@glanz/supabase-client";
import { CategoryCard } from "@/components/category-card";

interface CategoryGridProps {
    categories: Category[];
}

export function CategoryGrid({ categories }: CategoryGridProps) {
    if (!categories || categories.length === 0) {
        return null;
    }

    return (
        <section className="py-6 sm:py-8 md:py-12 lg:py-20 bg-white">
            <div className="px-3 sm:px-4 md:px-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 md:mb-8 lg:mb-12 gap-2 sm:gap-4">
                    <div>
                        <h2 className="text-lg sm:text-xl md:text-2xl lg:text-4xl font-bold mb-1 sm:mb-2 tracking-tight text-gray-900">
                            Shop by Category
                        </h2>
                        <p className="text-gray-600 text-xs sm:text-sm md:text-base">
                            Explore our curated costume collections for every occasion
                        </p>
                    </div>
                    <Link
                        href="/categories"
                        className="group flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm md:text-base text-(--primary) font-semibold hover:text-(--primary)/80 transition-all px-3 sm:px-4 md:px-6 py-1.5 sm:py-2 md:py-3 rounded-full border-2 border-(--primary) hover:bg-(--primary)/5 whitespace-nowrap"
                    >
                        View All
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
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 md:gap-4 lg:gap-6">
                    {categories.map((category) => (
                        <CategoryCard key={category.id} category={category} />
                    ))}
                </div>
            </div>
        </section>
    );
}
