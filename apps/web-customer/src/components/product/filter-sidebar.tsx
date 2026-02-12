"use client";

import { useState } from "react";
import { useFilterStore, GenderOption, AgeGroupOption } from "@/stores/use-filter-store";
import { Category } from "@glanz/contracts";
import { createBrowserClient } from "@supabase/ssr";
import { getCategories } from "@glanz/supabase-client";
import { formatPrice } from "@/lib/formatters";

interface FilterSidebarProps {
    initialCategories?: Category[];
}

const GENDER_OPTIONS: { value: GenderOption; label: string }[] = [
    { value: "male", label: "Men" },
    { value: "female", label: "Women" },
    { value: "unisex", label: "Unisex" },
];

const AGE_GROUP_OPTIONS: { value: AgeGroupOption; label: string }[] = [
    { value: "child", label: "Kids" },
    { value: "teen", label: "Teens" },
    { value: "adult", label: "Adults" },
];

export function FilterSidebar({ initialCategories = [] }: FilterSidebarProps) {
    const {
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        toggleCategory,
        toggleGender,
        toggleAgeGroup,
        setPriceRange,
        setIncludeOutOfStock,
        resetFilters,
    } = useFilterStore();

    // Local state for categories pagination
    const [categories, setCategories] = useState<Category[]>(initialCategories);
    const [offset, setOffset] = useState(initialCategories.length);
    const [hasMore, setHasMore] = useState(initialCategories.length === 6); // Assuming limit is 6
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const loadMoreCategories = async () => {
        setIsLoadingMore(true);
        const supabase = createBrowserClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        );

        const limit = 6;
        const { data, error } = await getCategories(supabase, undefined, undefined, limit, offset, "product_count");

        if (data) {
            setCategories((prev) => [...prev, ...data]);
            setOffset((prev) => prev + limit);
            if (data.length < limit) {
                setHasMore(false);
            }
        } else if (error) {
            console.error("Error loading more categories:", error);
        }
        setIsLoadingMore(false);
    };

    return (
        <div className="w-full bg-background rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-gray-900">Filters</h3>
                <button onClick={resetFilters} className="cursor-pointer text-sm text-(--primary) hover:underline">
                    Clear All
                </button>
            </div>

            {/* Categories */}
            <div className="mb-8">
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Categories</h4>
                <div className="space-y-3">
                    {categories.map((cat) => (
                        <label key={cat.id} className="flex items-center gap-3 cursor-pointer group">
                            <div className="relative flex items-center">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes(cat.slug)}
                                    onChange={() => toggleCategory(cat.slug)}
                                    className="peer h-5 w-5 rounded border-gray-300 text-(--primary) focus:ring-(--primary)/20 transition-all"
                                />
                            </div>
                            <span
                                className={`transition-colors ${selectedCategories.includes(cat.slug) ? "text-(--primary) font-medium" : "text-gray-600 group-hover:text-(--primary)"}`}
                            >
                                {cat.name}
                            </span>
                        </label>
                    ))}
                </div>
                {hasMore && (
                    <button
                        onClick={loadMoreCategories}
                        disabled={isLoadingMore}
                        className="mt-4 text-sm font-medium text-(--primary) hover:underline disabled:opacity-50"
                    >
                        {isLoadingMore ? "Loading..." : "Show More"}
                    </button>
                )}
            </div>

            {/* Gender */}
            <div className="mb-8">
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Gender</h4>
                <div className="space-y-3">
                    {GENDER_OPTIONS.map((option) => (
                        <label key={option.value} className="flex items-center gap-3 cursor-pointer group">
                            <input
                                type="checkbox"
                                checked={selectedGenders.includes(option.value)}
                                onChange={() => toggleGender(option.value)}
                                className="h-5 w-5 rounded border-gray-300 text-(--primary) focus:ring-(--primary)/20 transition-all"
                            />
                            <span
                                className={`transition-colors ${selectedGenders.includes(option.value) ? "text-(--primary) font-medium" : "text-gray-600 group-hover:text-(--primary)"}`}
                            >
                                {option.label}
                            </span>
                        </label>
                    ))}
                </div>
            </div>

            {/* Age Group */}
            <div className="mb-8">
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Age Group</h4>
                <div className="space-y-3">
                    {AGE_GROUP_OPTIONS.map((option) => (
                        <label key={option.value} className="flex items-center gap-3 cursor-pointer group">
                            <input
                                type="checkbox"
                                checked={selectedAgeGroups.includes(option.value)}
                                onChange={() => toggleAgeGroup(option.value)}
                                className="h-5 w-5 rounded border-gray-300 text-(--primary) focus:ring-(--primary)/20 transition-all"
                            />
                            <span
                                className={`transition-colors ${selectedAgeGroups.includes(option.value) ? "text-(--primary) font-medium" : "text-gray-600 group-hover:text-(--primary)"}`}
                            >
                                {option.label}
                            </span>
                        </label>
                    ))}
                </div>
            </div>

            {/* Ratings */}
            <div className="mb-8">
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Customer Ratings</h4>
                <div className="space-y-3">
                    {[4, 3, 2, 1].map((rating) => (
                        <label key={rating} className="flex items-center gap-3 cursor-pointer group">
                            <input
                                type="radio"
                                name="rating"
                                checked={useFilterStore.getState().minRating === rating}
                                onChange={() => useFilterStore.getState().setMinRating(rating)}
                                className="h-4 w-4 border-gray-300 text-(--primary) focus:ring-(--primary)/20 transition-all"
                            />
                            <div className="flex items-center gap-1.5">
                                <span className="text-sm font-bold text-gray-700">{rating}★ & Above</span>
                                <div className="flex gap-0.5">
                                    {[...Array(5)].map((_, i) => (
                                        <svg 
                                            key={i} 
                                            className={`w-3 h-3 ${i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200 fill-gray-200"}`}
                                            viewBox="0 0 20 20"
                                        >
                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                        </svg>
                                    ))}
                                </div>
                            </div>
                        </label>
                    ))}
                </div>
            </div>

            {/* Price Range */}
            <div className="mb-8">
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Price Range</h4>
                <div className="space-y-4">
                    <input
                        type="range"
                        min="0"
                        max="10000"
                        step="100"
                        value={priceRange[1]}
                        onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-(--primary)"
                    />
                    <div className="flex items-center justify-between text-xs font-bold text-gray-900 bg-gray-50 p-2 rounded-lg">
                        <span>₹{priceRange[0]}</span>
                        <span className="text-primary">UP TO ₹{formatPrice(priceRange[1])}+</span>
                    </div>
                </div>
            </div>

            {/* Availability */}
            <div>
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Availability</h4>
                <label className="flex items-center gap-3 cursor-pointer group">
                    <input
                        type="checkbox"
                        checked={includeOutOfStock}
                        onChange={(e) => setIncludeOutOfStock(e.target.checked)}
                        className="peer h-5 w-5 rounded border-gray-300 text-(--primary) focus:ring-(--primary)/20 transition-all"
                    />
                    <span className="text-gray-600 group-hover:text-(--primary) transition-colors">
                        Include out of stock
                    </span>
                </label>
            </div>
        </div>
    );
}
