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
        <section className="py-6 md:py-24 bg-[var(--background)]">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-end mb-10 md:mb-16 gap-4">
                    <div>
                        <h2 className="text-2xl md:text-4xl font-bold mb-2 md:mb-3 tracking-tight text-gray-900">
                            Shop by Category
                        </h2>
                        <p className="text-gray-500 text-sm md:text-lg font-light">
                            Explore our curated collections for every occasion
                        </p>
                    </div>
                    <Link
                        href="/categories"
                        className="group flex items-center gap-2 text-sm md:text-base text-[var(--primary)] font-semibold hover:text-blue-700 transition-all px-4 py-2 md:px-6 md:py-3 rounded-full bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 whitespace-nowrap"
                    >
                        View All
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
                </div>

                <div className="flex overflow-x-auto pb-6 -mx-6 px-6 gap-4 snap-x md:grid md:grid-cols-3 lg:grid-cols-6 md:gap-8 md:pb-0 md:mx-0 md:px-0 scrollbar-hide">
                    {categories.map((category) => (
                        <div key={category.id} className="snap-center">
                            <CategoryCard category={category} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
