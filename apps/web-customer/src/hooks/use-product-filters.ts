"use client";

import { useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import { useFilterStore, SortOption, GenderOption, AgeGroupOption } from "@/stores/use-filter-store";

export function useProductFilters() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const params = useParams();
    const currentSlug = params?.slug as string | undefined;
    const isUpdatingUrl = useRef(false);
    const lastSyncedUrl = useRef("");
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
        vendorId,
        setCategories,
        setGenders,
        setAgeGroups,
        setPriceRange,
        setIncludeOutOfStock,
        setShowDeals,
        setSortOption,
        setSearchQuery,
        setVendorId,
    } = useFilterStore();

    // 1. Sync from URL to Store
    useEffect(() => {
        const currentSearch = searchParams.toString();
        // Skip if this URL was just set by us
        if (isUpdatingUrl.current && currentSearch === lastSyncedUrl.current) {
            isUpdatingUrl.current = false;
            return;
        }

        // Avoid re-syncing the same URL multiple times
        if (currentSearch === lastSyncedUrl.current && isHydratedRef.current) {
            return;
        }

        lastSyncedUrl.current = currentSearch;

        // Categories - Always include currentSlug if on a specialized route
        const categoriesFromUrl = searchParams.getAll("category");
        const uniqueCategories = new Set(categoriesFromUrl);
        if (currentSlug) uniqueCategories.add(currentSlug);
        setCategories(Array.from(uniqueCategories));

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

        const vId = searchParams.get("vendor_id");
        if (vId !== vendorId) setVendorId(vId);

        // Mark hydration as complete after first URL sync
        isHydratedRef.current = true;
    }, [
        searchParams,
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        showDeals,
        sortOption,
        searchQuery,
        vendorId,
        setCategories,
        setGenders,
        setAgeGroups,
        setPriceRange,
        setIncludeOutOfStock,
        setShowDeals,
        setSortOption,
        setSearchQuery,
        setVendorId,
    ]);

    // 2. Sync from Store to URL
    useEffect(() => {
        // Wait for initial hydration from URL
        if (!isHydratedRef.current) return;

        const params = new URLSearchParams();

        if (selectedCategories.length > 0) {
            selectedCategories.forEach((c) => {
                // Skip appending if it's the current slug (already in path)
                if (c === currentSlug) return;
                params.append("category", c);
            });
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

        if (vendorId) {
            params.set("vendor_id", vendorId);
        }

        const newSearch = params.toString();
        const currentSearch = searchParams.toString();

        // Only update if something actually changed and we're not currently syncing from URL
        if (newSearch !== currentSearch) {
            const timeout = setTimeout(() => {
                isUpdatingUrl.current = true;
                lastSyncedUrl.current = newSearch;
                
                const currentPath = window.location.pathname;
                
                // Determine if we should redirect to /products
                // Discovery filters: gender, age, search, or multiple categories, or category != current slug
                const isDiscoveryFilterActive = 
                    selectedGenders.length > 0 || 
                    selectedAgeGroups.length > 0 || 
                    searchQuery.length > 0 || 
                    selectedCategories.length > 1 ||
                    (selectedCategories.length === 1 && selectedCategories[0] !== currentSlug) ||
                    (selectedCategories.length === 0 && currentSlug);

                let basePath = currentPath;
                if (currentPath.startsWith("/category/") && isDiscoveryFilterActive) {
                    basePath = "/products";
                } else if (!currentPath.startsWith("/category/") && !currentPath.startsWith("/vendors/") && !currentPath.startsWith("/search")) {
                    basePath = "/products";
                }
                
                router.push(`${basePath}?${newSearch}`, { scroll: false });
                
                // Safety reset in case router navigation is suppressed
                setTimeout(() => {
                    isUpdatingUrl.current = false;
                }, 500);
            }, 300); // Increased debounce for stability

            return () => clearTimeout(timeout);
        }
    }, [
        selectedCategories,
        selectedGenders,
        selectedAgeGroups,
        priceRange,
        includeOutOfStock,
        showDeals,
        sortOption,
        searchQuery,
        vendorId,
        router,
        searchParams,
    ]);

    return {
        isHydratedRef,
    };
}
