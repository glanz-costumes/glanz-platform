"use client";

import { useEffect } from "react";
import { Category } from "@glanz/supabase-client";
import { CategoryCard } from "@/components/category-card";
import { useIntersectionObserver } from "@/hooks/use-intersection-observer";
import { useCategoriesStore } from "@/stores/use-categories-store";

interface CategoryInfiniteListProps {
    initialCategories: Category[];
}

export function CategoryInfiniteList({ initialCategories }: CategoryInfiniteListProps) {
    const { categories, hasMore, loading, setCategories, fetchMoreCategories } = useCategoriesStore();

    const { targetRef, isIntersecting } = useIntersectionObserver({
        rootMargin: "200px",
    });

    // Initialize store with server data on mount
    useEffect(() => {
        setCategories(initialCategories);
    }, [initialCategories, setCategories]);

    // Infinite scroll
    useEffect(() => {
        if (isIntersecting && hasMore && !loading) {
            fetchMoreCategories();
        }
    }, [isIntersecting, hasMore, loading, fetchMoreCategories]);

    return (
        <div className="bg-background min-h-screen pb-6 sm:pb-8">
            {/* Header / Title Area */}
            <div className="border-b border-gray-200">
                <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                    <h1 className="text-[clamp(1.25rem,4vw,2.25rem)] font-black font-playfair-custom text-gray-900 tracking-tight leading-none mb-1 sm:mb-2">
                        Shop by Category
                    </h1>
                    <p className="text-gray-500 text-[9px] sm:text-xs font-black uppercase tracking-[0.15em] mt-1.5 sm:mt-2">
                        Explore our curated collections for every occasion.
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-8">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-4 md:gap-8">
                    {categories.map((category) => (
                        <CategoryCard key={category.id} category={category} />
                    ))}
                </div>

                {hasMore && (
                    <div ref={targetRef} className="py-8 sm:py-12">
                        {loading && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-4 md:gap-8 animate-pulse">
                                {[...Array(6)].map((_, i) => (
                                    <div key={i} className="flex flex-col items-center gap-2">
                                        <div className="w-full aspect-square bg-gray-200 rounded-full"></div>
                                        <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
