"use client";

import { useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFilterStore, SortOption, GenderOption, AgeGroupOption } from "@/stores/use-filter-store";

export function useProductFilters() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const isUpdatingUrl = useRef(false);
    const isInitialMount = useRef(true);
    const isHydratedRef = useRef(false);

    const {
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        showDeals,
        sortOption,
        searchQuery,
        setCategories,
        setGenders,
        setAgeGroups,
        setPriceRange,
        setIncludeOutOfStock,
        setShowDeals,
        setSortOption,
        setSearchQuery,
    } = useFilterStore();

    // 1. Sync from URL to Store on Mount only
    useEffect(() => {
        // Skip if we're the ones who updated the URL
        if (isUpdatingUrl.current) {
            isUpdatingUrl.current = false;
            return;
        }

        // Categories
        const categories = searchParams.getAll("category");
        setCategories(categories);

        // Price
        const minPrice = searchParams.get("min_price");
        const maxPrice = searchParams.get("max_price");
        if (minPrice && maxPrice) {
            setPriceRange([Number(minPrice), Number(maxPrice)]);
        } else {
            setPriceRange([0, 10000]);
        }

        // Include Out of Stock
        const includeOos = searchParams.get("include_out_of_stock");
        setIncludeOutOfStock(includeOos === "true");

        // Deals
        const deals = searchParams.get("deals");
        setShowDeals(deals === "true");

        // Gender
        const genders = searchParams.getAll("gender") as GenderOption[];
        setGenders(genders);

        // Age Groups
        const ageGroups = searchParams.getAll("age_group") as AgeGroupOption[];
        setAgeGroups(ageGroups);

        // Sort
        const sort = searchParams.get("sort");
        setSortOption(sort ? (sort as SortOption) : "newest");

        // Search
        const search = searchParams.get("search");
        setSearchQuery(search || "");

        isInitialMount.current = false;

        // Mark hydration as complete after URL sync
        isHydratedRef.current = true;
    }, [
        searchParams,
        setCategories,
        setGenders,
        setAgeGroups,
        setPriceRange,
        setIncludeOutOfStock,
        setShowDeals,
        setSortOption,
        setSearchQuery,
    ]);

    // 2. Sync from Store to URL (skip on initial mount)
    const updateUrl = useCallback(() => {
        const params = new URLSearchParams();

        if (selectedCategories.length > 0) {
            selectedCategories.forEach((c) => params.append("category", c));
        }

        if (selectedGenders.length > 0) {
            selectedGenders.forEach((g) => params.append("gender", g));
        }

        if (selectedAgeGroups.length > 0) {
            selectedAgeGroups.forEach((a) => params.append("age_group", a));
        }

        if (priceRange[0] > 0 || priceRange[1] < 10000) {
            params.set("min_price", priceRange[0].toString());
            params.set("max_price", priceRange[1].toString());
        }

        if (includeOutOfStock) {
            params.set("include_out_of_stock", "true");
        }

        if (showDeals) {
            params.set("deals", "true");
        }

        if (sortOption !== "newest") {
            params.set("sort", sortOption);
        }

        if (searchQuery) {
            params.set("search", searchQuery);
        }

        // Mark that we're about to update URL (to skip URL->Store sync)
        isUpdatingUrl.current = true;
        router.push(`/products?${params.toString()}`, { scroll: false });
    }, [
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        showDeals,
        sortOption,
        searchQuery,
        router,
    ]);

    // Automatically update URL when state changes (skip initial mount)
    useEffect(() => {
        // Skip the initial mount to avoid overwriting URL params
        if (isInitialMount.current) {
            return;
        }

        const timeout = setTimeout(() => {
            updateUrl();
        }, 100);

        return () => clearTimeout(timeout);
    }, [
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        showDeals,
        sortOption,
        searchQuery,
        updateUrl,
    ]);

    return {
        updateUrl,
        isHydratedRef,
    };
}
