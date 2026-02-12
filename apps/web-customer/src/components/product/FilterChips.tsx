"use client";

import { X } from "lucide-react";
import { useFilterStore, GenderOption, AgeGroupOption } from "@/stores/use-filter-store";

interface FilterChipsProps {
    categories: { name: string; slug: string }[];
}

export function FilterChips({ categories }: FilterChipsProps) {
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

    const hasFilters =
        selectedCategories.length > 0 ||
        selectedGenders.length > 0 ||
        selectedAgeGroups.length > 0 ||
        priceRange[1] < 10000 ||
        includeOutOfStock ||
        searchQuery ||
        minRating !== null;

    if (!hasFilters) return null;

    const getCategoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name || slug;

    return (
        <div className="flex flex-wrap items-center gap-2 mb-6">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mr-1">
                Active Filters:
            </span>

            {searchQuery && (
                <Chip
                    label={`Search: ${searchQuery}`}
                    onRemove={() => setSearchQuery("")}
                />
            )}

            {selectedCategories.map((slug) => (
                <Chip
                    key={slug}
                    label={getCategoryName(slug)}
                    onRemove={() => toggleCategory(slug)}
                />
            ))}

            {selectedGenders.map((gender) => (
                <Chip
                    key={gender}
                    label={gender.charAt(0).toUpperCase() + gender.slice(1)}
                    onRemove={() => toggleGender(gender as GenderOption)}
                />
            ))}

            {selectedAgeGroups.map((age) => (
                <Chip
                    key={age}
                    label={age.charAt(0).toUpperCase() + age.slice(1)}
                    onRemove={() => toggleAgeGroup(age as AgeGroupOption)}
                />
            ))}

            {priceRange[1] < 10000 && (
                <Chip
                    label={`Under ₹${priceRange[1]}`}
                    onRemove={() => setPriceRange([0, 10000])}
                />
            )}

            {minRating !== null && (
                <Chip
                    label={`${minRating}★ & Above`}
                    onRemove={() => setMinRating(null)}
                />
            )}

            {includeOutOfStock && (
                <Chip
                    label="Incl. Out of Stock"
                    onRemove={() => setIncludeOutOfStock(false)}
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
