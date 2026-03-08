"use client";

import { X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useFilterStore, GenderOption, AgeGroupOption } from "@/stores/use-filter-store";
import { queryKeys } from "@/lib/query-keys";

interface FilterChipsProps {
    categories: { name: string; slug: string }[];
}

export function FilterChips({ categories }: FilterChipsProps) {
    const queryClient = useQueryClient();
    const {
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        searchQuery,
        minRating,
        toggleCategory,
        toggleGender,
        toggleAgeGroup,
        setPriceRange,
        setIncludeOutOfStock,
        setSearchQuery,
        setMinRating,
    } = useFilterStore();

    // Helper function to refetch products when filters change
    const refetchProducts = async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
        await queryClient.refetchQueries({ queryKey: queryKeys.products.all });
    };

    const hasFilters =
        selectedCategories.length > 0 ||
        selectedGenders.length > 0 ||
        selectedAgeGroups.length > 0 ||
        priceRange[0] > 0 ||
        priceRange[1] < 10000 ||
        includeOutOfStock ||
        searchQuery ||
        minRating !== null;

    if (!hasFilters) return null;

    const getCategoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name || slug;

    return (
        <div className="flex flex-wrap items-center gap-2 mb-6">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mr-1">
                Active Filters:
            </span>

            {searchQuery && (
                <Chip
                    label={`Search: ${searchQuery}`}
                    onRemove={async () => {
                        setSearchQuery("");
                        await refetchProducts();
                    }}
                />
            )}

            {selectedCategories.map((slug) => (
                <Chip
                    key={slug}
                    label={getCategoryName(slug)}
                    onRemove={async () => {
                        toggleCategory(slug);
                        await refetchProducts();
                    }}
                />
            ))}

            {selectedGenders.map((gender) => (
                <Chip
                    key={gender}
                    label={gender.charAt(0).toUpperCase() + gender.slice(1)}
                    onRemove={async () => {
                        toggleGender(gender as GenderOption);
                        await refetchProducts();
                    }}
                />
            ))}

            {selectedAgeGroups.map((age) => (
                <Chip
                    key={age}
                    label={age.charAt(0).toUpperCase() + age.slice(1)}
                    onRemove={async () => {
                        toggleAgeGroup(age as AgeGroupOption);
                        await refetchProducts();
                    }}
                />
            ))}

            {(priceRange[0] > 0 || priceRange[1] < 10000) && (
                <Chip
                    label={
                        priceRange[0] > 0 && priceRange[1] < 10000
                            ? `₹${priceRange[0].toLocaleString()} to ₹${priceRange[1].toLocaleString()}`
                            : priceRange[0] > 0
                            ? `Above ₹${priceRange[0].toLocaleString()}`
                            : `Under ₹${priceRange[1].toLocaleString()}`
                    }
                    onRemove={async () => {
                        setPriceRange([0, 10000]);
                        await refetchProducts();
                    }}
                />
            )}

            {minRating !== null && (
                <Chip
                    label={`${minRating}★ & Above`}
                    onRemove={async () => {
                        setMinRating(null);
                        await refetchProducts();
                    }}
                />
            )}

            {includeOutOfStock && (
                <Chip
                    label="Incl. Out of Stock"
                    onRemove={async () => {
                        setIncludeOutOfStock(false);
                        await refetchProducts();
                    }}
                />
            )}
        </div>
    );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
    return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/5 border border-primary/20 rounded-full text-xs font-bold text-primary transition-all hover:bg-primary/10">
            <span>{label}</span>
            <button
                onClick={onRemove}
                className="p-0.5 hover:bg-primary/20 rounded-full transition-colors"
                aria-label={`Remove ${label} filter`}
            >
                <X className="w-3 h-3" />
            </button>
        </div>
    );
}
