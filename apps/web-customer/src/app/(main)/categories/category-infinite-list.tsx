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
        <div className="bg-gray-50 min-h-screen pb-8">
            {/* Header / Title Area */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-6 py-6">
                    <h1 className="text-2xl md:text-5xl font-bold text-gray-900 mb-2">Shop by Category</h1>
                    <p className="text-gray-500 text-sm md:text-lg">Explore our curated collections for every occasion.</p>
                </div>
            </div>

            <div className="container mx-auto px-6 py-8">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 md:gap-8">
                    {categories.map((category) => (
                        <CategoryCard key={category.id} category={category} />
                    ))}
                </div>

                {hasMore && (
                    <div ref={targetRef} className="py-12 flex justify-center">
                        {loading && (
                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[var(--primary)]"></div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
