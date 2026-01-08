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
        <section className="py-12 md:py-20 bg-white">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 md:mb-16 gap-4">
                    <div>
                        <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3 tracking-tight text-gray-900">
                            Shop by Category
                        </h2>
                        <p className="text-gray-600 text-base md:text-lg">
                            Explore our curated costume collections for every occasion
                        </p>
                    </div>
                    <Link
                        href="/categories"
                        className="group flex items-center gap-2 text-sm md:text-base text-[var(--primary)] font-semibold hover:text-[var(--primary)]/80 transition-all px-6 py-3 rounded-full border-2 border-[var(--primary)] hover:bg-[var(--primary)]/5 whitespace-nowrap"
                    >
                        View All Categories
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
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
                    {categories.map((category) => (
                        <CategoryCard key={category.id} category={category} />
                    ))}
                </div>
            </div>
        </section>
    );
}
