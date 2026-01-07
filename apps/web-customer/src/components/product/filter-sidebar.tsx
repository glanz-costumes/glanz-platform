"use client";

import { useState } from "react";
import { useFilterStore, GenderOption } from "@/stores/use-filter-store";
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

export function FilterSidebar({ initialCategories = [] }: FilterSidebarProps) {
    const {
        selectedCategories,
        selectedGenders,
        priceRange,
        includeOutOfStock,
        toggleCategory,
        toggleGender,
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
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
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
        <div className="w-full bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-gray-900">Filters</h3>
                <button onClick={resetFilters} className="cursor-pointer text-sm text-[var(--primary)] hover:underline">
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
                                    className="peer h-5 w-5 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]/20 transition-all"
                                />
                            </div>
                            <span
                                className={`transition-colors ${selectedCategories.includes(cat.slug) ? "text-[var(--primary)] font-medium" : "text-gray-600 group-hover:text-[var(--primary)]"}`}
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
                        className="mt-4 text-sm font-medium text-[var(--primary)] hover:underline disabled:opacity-50"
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
                                className="h-5 w-5 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]/20 transition-all"
                            />
                            <span
                                className={`transition-colors ${selectedGenders.includes(option.value) ? "text-[var(--primary)] font-medium" : "text-gray-600 group-hover:text-[var(--primary)]"}`}
                            >
                                {option.label}
                            </span>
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
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[var(--primary)]"
                    />
                    <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>₹{priceRange[0]}</span>
                        <span>₹{formatPrice(priceRange[1])}+</span>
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
                        className="peer h-5 w-5 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]/20 transition-all"
                    />
                    <span className="text-gray-600 group-hover:text-[var(--primary)] transition-colors">
                        Include out of stock
                    </span>
                </label>
            </div>
        </div>
    );
}
