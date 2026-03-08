"use client";

import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useFilterStore, GenderOption, AgeGroupOption } from "@/stores/use-filter-store";
import { Category } from "@glanz/contracts";
import { queryKeys } from "@/lib/query-keys";
import { createBrowserClient } from "@supabase/ssr";
import { getCategories } from "@glanz/supabase-client";
import { formatPrice } from "@/lib/formatters";

interface FilterSidebarProps {
    initialCategories?: Category[];
    isInDialog?: boolean;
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

export function FilterSidebar({ initialCategories = [], isInDialog = false }: FilterSidebarProps) {
    const queryClient = useQueryClient();
    const {
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        minRating,
        toggleCategory,
        toggleGender,
        toggleAgeGroup,
        setPriceRange,
        setIncludeOutOfStock,
        resetFilters,
    } = useFilterStore();

    // Local state for price range inputs (not applied until user clicks Apply)
    // Use string values to allow empty inputs
    const [localMinPrice, setLocalMinPrice] = useState<string>(priceRange[0].toString());
    const [localMaxPrice, setLocalMaxPrice] = useState<string>(priceRange[1].toString());
    
    // Update local state when priceRange changes from outside (e.g., reset filters)
    useEffect(() => {
        setLocalMinPrice(priceRange[0].toString());
        setLocalMaxPrice(priceRange[1].toString());
    }, [priceRange]);

    // Calculate active filter count
    const activeFilterCount = 
        selectedCategories.length +
        selectedGenders.length +
        selectedAgeGroups.length +
        (priceRange[0] > 0 || priceRange[1] < 10000 ? 1 : 0) +
        (minRating !== null ? 1 : 0) +
        (includeOutOfStock ? 1 : 0);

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
        <div className={`w-full ${isInDialog ? 'bg-transparent' : 'bg-background rounded-2xl border border-gray-100'} ${isInDialog ? 'p-0' : 'p-4 sm:p-6'}`}>
            {!isInDialog && (
                <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold text-base sm:text-lg text-gray-900">Filters</h3>
                    <button 
                        onClick={async () => {
                            resetFilters();
                            // Scroll to top when filters are cleared
                            window.scrollTo({ top: 0, behavior: "smooth" });
                            // Invalidate and refetch products query immediately
                            await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
                            await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
                        }} 
                        className="cursor-pointer text-xs sm:text-sm text-primary hover:underline font-medium transition-colors"
                    >
                        Clear All
                    </button>
                </div>
            )}

            {/* Categories */}
            <div className="mb-6 sm:mb-8">
                <h4 className="font-semibold text-xs sm:text-sm text-gray-900 mb-3 sm:mb-4 uppercase tracking-wide">Categories</h4>
                <div className={`space-y-2.5 sm:space-y-3 ${isInDialog ? 'max-h-[250px]' : 'max-h-[300px] sm:max-h-none'} overflow-y-auto`}>
                    {categories.map((cat) => (
                        <label key={cat.id} className="flex items-center gap-3 cursor-pointer group py-1">
                            <div className="relative flex items-center">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes(cat.slug)}
                                    onChange={async () => {
                                        toggleCategory(cat.slug);
                                        await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
                                        await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
                                    }}
                                    className="peer h-4 w-4 sm:h-5 sm:w-5 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                                />
                            </div>
                            <span
                                className={`text-sm sm:text-base transition-colors ${selectedCategories.includes(cat.slug) ? "text-primary font-medium" : "text-gray-600 group-hover:text-primary"}`}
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
                        className="mt-3 sm:mt-4 text-xs sm:text-sm font-medium text-primary hover:underline disabled:opacity-50 transition-opacity"
                    >
                        {isLoadingMore ? "Loading..." : "Show More"}
                    </button>
                )}
            </div>

            {/* Gender */}
            <div className="mb-6 sm:mb-8">
                <h4 className="font-semibold text-xs sm:text-sm text-gray-900 mb-3 sm:mb-4 uppercase tracking-wide">Gender</h4>
                <div className="space-y-2.5 sm:space-y-3">
                    {GENDER_OPTIONS.map((option) => (
                        <label key={option.value} className="flex items-center gap-3 cursor-pointer group py-1">
                            <input
                                type="checkbox"
                                checked={selectedGenders.includes(option.value)}
                                onChange={async () => {
                                    toggleGender(option.value);
                                    await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
                                    await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
                                }}
                                className="h-4 w-4 sm:h-5 sm:w-5 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                            />
                            <span
                                className={`text-sm sm:text-base transition-colors ${selectedGenders.includes(option.value) ? "text-primary font-medium" : "text-gray-600 group-hover:text-primary"}`}
                            >
                                {option.label}
                            </span>
                        </label>
                    ))}
                </div>
            </div>

            {/* Age Group */}
            <div className="mb-6 sm:mb-8">
                <h4 className="font-semibold text-xs sm:text-sm text-gray-900 mb-3 sm:mb-4 uppercase tracking-wide">Age Group</h4>
                <div className="space-y-2.5 sm:space-y-3">
                    {AGE_GROUP_OPTIONS.map((option) => (
                        <label key={option.value} className="flex items-center gap-3 cursor-pointer group py-1">
                            <input
                                type="checkbox"
                                checked={selectedAgeGroups.includes(option.value)}
                                onChange={async () => {
                                    toggleAgeGroup(option.value);
                                    await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
                                    await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
                                }}
                                className="h-4 w-4 sm:h-5 sm:w-5 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                            />
                            <span
                                className={`text-sm sm:text-base transition-colors ${selectedAgeGroups.includes(option.value) ? "text-primary font-medium" : "text-gray-600 group-hover:text-primary"}`}
                            >
                                {option.label}
                            </span>
                        </label>
                    ))}
                </div>
            </div>

            {/* Ratings */}
            <div className="mb-6 sm:mb-8">
                <h4 className="font-semibold text-xs sm:text-sm text-gray-900 mb-3 sm:mb-4 uppercase tracking-wide">Customer Ratings</h4>
                <div className="space-y-2.5 sm:space-y-3">
                    {[4, 3, 2, 1].map((rating) => (
                        <label key={rating} className="flex items-center gap-3 cursor-pointer group py-1">
                            <input
                                type="radio"
                                name="rating"
                                checked={useFilterStore.getState().minRating === rating}
                                onChange={async () => {
                                    useFilterStore.getState().setMinRating(rating);
                                    await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
                                    await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
                                }}
                                className="h-4 w-4 border-gray-300 text-primary focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                            />
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                <span className="text-xs sm:text-sm font-bold text-gray-700">{rating}★ & Above</span>
                                <div className="flex gap-0.5">
                                    {[...Array(5)].map((_, i) => (
                                        <svg 
                                            key={i} 
                                            className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200 fill-gray-200"}`}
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
            <div className="mb-6 sm:mb-8">
                <h4 className="font-semibold text-xs sm:text-sm text-gray-900 mb-3 sm:mb-4 uppercase tracking-wide">Price Range</h4>
                <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <div className="flex-1">
                            <label className="block text-xs text-gray-600 mb-1.5">Min Price (₹)</label>
                            <input
                                type="number"
                                min="0"
                                step="100"
                                value={localMinPrice}
                                onChange={(e) => {
                                    setLocalMinPrice(e.target.value);
                                }}
                                onBlur={(e) => {
                                    const value = parseInt(e.target.value) || 0;
                                    const maxValue = parseInt(localMaxPrice) || 10000;
                                    const min = Math.max(0, Math.min(value, maxValue));
                                    setLocalMinPrice(min.toString());
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-base sm:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                placeholder="0"
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs text-gray-600 mb-1.5">Max Price (₹)</label>
                            <input
                                type="number"
                                min="0"
                                step="100"
                                value={localMaxPrice}
                                onChange={(e) => {
                                    setLocalMaxPrice(e.target.value);
                                }}
                                onBlur={(e) => {
                                    const value = parseInt(e.target.value) || 10000;
                                    const minValue = parseInt(localMinPrice) || 0;
                                    const max = Math.max(minValue, Math.min(value, 10000));
                                    setLocalMaxPrice(max.toString());
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-base sm:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                placeholder="10000"
                            />
                        </div>
                    </div>
                    <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-gray-900 bg-gray-50 p-2.5 sm:p-3 rounded-lg">
                        <span>₹{formatPrice(parseInt(localMinPrice) || 0)}</span>
                        <span className="text-gray-400">to</span>
                        <span className="text-primary">₹{formatPrice(parseInt(localMaxPrice) || 10000)}</span>
                    </div>
                    <button
                        onClick={async () => {
                            const min = parseInt(localMinPrice) || 0;
                            const max = parseInt(localMaxPrice) || 10000;
                            const minValue = Math.max(0, Math.min(min, max));
                            const maxValue = Math.max(minValue, Math.min(max, 10000));
                            setPriceRange([minValue, maxValue]);
                            // Scroll to top when filter is applied
                            window.scrollTo({ top: 0, behavior: "smooth" });
                            // Invalidate and refetch products query immediately
                            await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
                            await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
                        }}
                        className="w-full h-10 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:ring-offset-2"
                    >
                        Apply Price Filter
                    </button>
                </div>
            </div>

            {/* Availability */}
            <div>
                <h4 className="font-semibold text-xs sm:text-sm text-gray-900 mb-3 sm:mb-4 uppercase tracking-wide">Availability</h4>
                <label className="flex items-center gap-3 cursor-pointer group py-1">
                    <input
                        type="checkbox"
                        checked={includeOutOfStock}
                        onChange={async (e) => {
                            setIncludeOutOfStock(e.target.checked);
                            await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
                            await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
                        }}
                        className="peer h-4 w-4 sm:h-5 sm:w-5 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                    />
                    <span className="text-sm sm:text-base text-gray-600 group-hover:text-primary transition-colors">
                        Include out of stock
                    </span>
                </label>
            </div>
        </div>
    );
}
