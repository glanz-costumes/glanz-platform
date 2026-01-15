"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Vendor } from "@glanz/contracts";

const VENDORS_PER_PAGE = 8;

// Extended vendor type with actual product count from products table
type VendorWithCount = Vendor & { active_product_count?: number };

interface VendorListingProps {
    vendors: VendorWithCount[];
    totalCount: number;
    cities: string[];
    states: string[];
    filters: {
        city?: string;
        state?: string;
        search?: string;
    };
}

export function VendorListing({
    vendors: initialVendors,
    totalCount: initialTotalCount,
    cities,
    states,
    filters,
}: VendorListingProps) {
    const router = useRouter();
    const [selectedCity, setSelectedCity] = useState(filters.city || "");
    const [selectedState, setSelectedState] = useState(filters.state || "");
    const [searchQuery, setSearchQuery] = useState(filters.search || "");

    // Infinite scroll state
    const [vendors, setVendors] = useState<VendorWithCount[]>(initialVendors);
    const [totalCount, setTotalCount] = useState(initialTotalCount);
    const [page, setPage] = useState(0);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(initialTotalCount > initialVendors.length);
    const sentinelRef = useRef<HTMLDivElement>(null);

    // Reset vendors when filters change via URL
    useEffect(() => {
        setVendors(initialVendors);
        setTotalCount(initialTotalCount);
        setPage(0);
        setHasMore(initialTotalCount > initialVendors.length);
    }, [initialVendors, initialTotalCount]);

    // Build URL params for API calls
    const buildParams = useCallback(
        (offset: number) => {
            const params = new URLSearchParams();
            params.set("limit", VENDORS_PER_PAGE.toString());
            params.set("offset", offset.toString());

            if (filters.city) params.set("city", filters.city);
            if (filters.state) params.set("state", filters.state);
            if (filters.search) params.set("search", filters.search);

            return params;
        },
        [filters.city, filters.state, filters.search]
    );

    // Load more vendors (for infinite scroll)
    const loadMore = useCallback(async () => {
        if (isLoadingMore || !hasMore) return;

        setIsLoadingMore(true);
        const nextPage = page + 1;
        const offset = nextPage * VENDORS_PER_PAGE;

        try {
            const params = buildParams(offset);
            const response = await fetch(`/api/vendors?${params.toString()}`);
            const data = await response.json();

            if (data.vendors && data.vendors.length > 0) {
                setVendors((prev) => [...prev, ...data.vendors]);
                setPage(nextPage);
                setHasMore(offset + data.vendors.length < (data.totalCount || 0));
            } else {
                setHasMore(false);
            }
        } catch (error) {
            console.error("Error loading more vendors:", error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [page, hasMore, isLoadingMore, buildParams]);

    // Intersection Observer for infinite scroll
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
                    loadMore();
                }
            },
            { rootMargin: "200px" }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore, hasMore, isLoadingMore]);

    const handleFilterChange = () => {
        const params = new URLSearchParams();
        if (selectedCity) params.set("city", selectedCity);
        if (selectedState) params.set("state", selectedState);
        if (searchQuery.trim()) params.set("search", searchQuery.trim());
        router.push(`/vendors?${params.toString()}`);
    };

    const handleClearFilters = () => {
        setSelectedCity("");
        setSelectedState("");
        setSearchQuery("");
        router.push("/vendors");
    };

    const hasActiveFilters = selectedCity || selectedState || searchQuery;

    return (
        <div className="min-h-screen bg-gray-50 pb-20 lg:pb-0">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
                <div className="container mx-auto px-4 lg:px-6 py-3 lg:py-8">
                    <h1 className="text-xl lg:text-4xl font-bold text-gray-900 mb-0.5 lg:mb-2">Shops & Vendors</h1>
                    <p className="text-gray-600 text-xs lg:text-base">Discover premium costume shops near you</p>
                </div>

                {/* Filters */}
                <div className="container mx-auto px-4 lg:px-6 pb-3 lg:pb-6 space-y-2 lg:space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleFilterChange()}
                            placeholder="Search shops..."
                            className="w-full pl-9 lg:pl-12 pr-10 lg:pr-12 py-2 lg:py-3 bg-gray-50 border border-gray-300 rounded-lg text-sm outline-none focus:bg-white focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/10 transition-all placeholder:text-gray-400"
                        />
                        <svg
                            className="w-4 h-4 lg:w-5 lg:h-5 absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                            />
                        </svg>
                        {searchQuery && (
                            <button
                                onClick={() => {
                                    setSearchQuery("");
                                    handleFilterChange();
                                }}
                                className="absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M6 18L18 6M6 6l12 12"
                                    />
                                </svg>
                            </button>
                        )}
                    </div>

                    {/* Location Filters */}
                    <div className="flex flex-row gap-2 lg:gap-3">
                        <select
                            value={selectedState}
                            onChange={(e) => setSelectedState(e.target.value)}
                            className="flex-1 min-w-0 px-2 lg:px-4 py-2 lg:py-2.5 bg-white border border-gray-300 rounded-lg text-xs lg:text-sm outline-none focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/10 transition-all"
                        >
                            <option value="">All States</option>
                            {states.map((state) => (
                                <option key={state} value={state}>
                                    {state}
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedCity}
                            onChange={(e) => setSelectedCity(e.target.value)}
                            className="flex-1 min-w-0 px-2 lg:px-4 py-2 lg:py-2.5 bg-white border border-gray-300 rounded-lg text-xs lg:text-sm outline-none focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/10 transition-all"
                        >
                            <option value="">All Cities</option>
                            {cities
                                .filter(
                                    (city) =>
                                        !selectedState ||
                                        initialVendors.some((v) => v.city === city && v.state === selectedState)
                                )
                                .map((city) => (
                                    <option key={city} value={city}>
                                        {city}
                                    </option>
                                ))}
                        </select>

                        <button
                            onClick={handleFilterChange}
                            className="px-3 lg:px-6 py-2 lg:py-2.5 bg-(--primary) text-white text-xs lg:text-sm font-medium rounded-lg hover:bg-(--primary)/90 transition-colors whitespace-nowrap"
                        >
                            Apply
                        </button>
                    </div>

                    {/* Active Filters Display - Only show applied filters from URL */}
                    {(filters.state || filters.city || filters.search) && (
                        <div className="flex flex-wrap gap-1.5 lg:gap-2 items-center text-xs lg:text-sm">
                            <span className="text-gray-500">Filters:</span>
                            {filters.state && (
                                <span className="px-2 lg:px-3 py-0.5 lg:py-1 bg-(--primary)/10 text-(--primary) rounded-full font-medium">
                                    {filters.state}
                                    <button
                                        onClick={() => {
                                            setSelectedState("");
                                            const params = new URLSearchParams();
                                            if (filters.city) params.set("city", filters.city);
                                            if (filters.search) params.set("search", filters.search);
                                            router.push(`/vendors?${params.toString()}`);
                                        }}
                                        className="ml-1 lg:ml-2 hover:text-(--primary)/70"
                                    >
                                        ×
                                    </button>
                                </span>
                            )}
                            {filters.city && (
                                <span className="px-2 lg:px-3 py-0.5 lg:py-1 bg-(--primary)/10 text-(--primary) rounded-full font-medium">
                                    {filters.city}
                                    <button
                                        onClick={() => {
                                            setSelectedCity("");
                                            const params = new URLSearchParams();
                                            if (filters.state) params.set("state", filters.state);
                                            if (filters.search) params.set("search", filters.search);
                                            router.push(`/vendors?${params.toString()}`);
                                        }}
                                        className="ml-1 lg:ml-2 hover:text-(--primary)/70"
                                    >
                                        ×
                                    </button>
                                </span>
                            )}
                            {filters.search && (
                                <span className="px-2 lg:px-3 py-0.5 lg:py-1 bg-(--primary)/10 text-(--primary) rounded-full font-medium">
                                    {filters.search}
                                    <button
                                        onClick={() => {
                                            setSearchQuery("");
                                            const params = new URLSearchParams();
                                            if (filters.state) params.set("state", filters.state);
                                            if (filters.city) params.set("city", filters.city);
                                            router.push(`/vendors?${params.toString()}`);
                                        }}
                                        className="ml-1 lg:ml-2 hover:text-(--primary)/70"
                                    >
                                        ×
                                    </button>
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Vendors Grid */}
            <div className="container mx-auto px-4 lg:px-6 py-8">
                {vendors.length === 0 ? (
                    <div className="text-center py-16">
                        <svg
                            className="w-16 h-16 mx-auto text-gray-300 mb-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                            />
                        </svg>
                        <p className="text-gray-500 text-lg mb-2">No shops found</p>
                        <p className="text-gray-400 text-sm mb-6">Try adjusting your filters or search criteria</p>
                        {hasActiveFilters && (
                            <button
                                onClick={handleClearFilters}
                                className="px-6 py-2.5 bg-(--primary) text-white font-medium rounded-lg hover:bg-(--primary)/90 transition-colors"
                            >
                                Clear All Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="mb-6">
                            <p className="text-gray-600 text-sm">
                                Showing <span className="font-semibold">{vendors.length}</span> of{" "}
                                <span className="font-semibold">{totalCount}</span> {totalCount === 1 ? "shop" : "shops"}
                                {filters.city && ` in ${filters.city}`}
                                {filters.state && !filters.city && ` in ${filters.state}`}
                            </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {vendors.map((vendor) => (
                                <VendorCard key={vendor.id} vendor={vendor} />
                            ))}
                        </div>

                        {/* Sentinel element for infinite scroll */}
                        <div ref={sentinelRef} className="h-4" />

                        {/* Loading more indicator */}
                        {isLoadingMore && (
                            <div className="flex justify-center py-8">
                                <div className="w-6 h-6 sm:w-8 sm:h-8 border-4 border-(--primary) border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

interface VendorCardProps {
    vendor: Vendor;
}

function VendorCard({ vendor }: VendorCardProps) {
    const location = [vendor.city, vendor.state].filter(Boolean).join(", ");

    return (
        <Link
            href={`/vendors/${vendor.store_slug}`}
            className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-200 hover:border-(--primary)/30"
        >
            {/* Banner */}
            <div className="relative w-full h-32 lg:h-40 bg-linear-to-br from-gray-100 to-gray-200 overflow-hidden">
                {vendor.banner_url ? (
                    <Image
                        src={vendor.banner_url}
                        alt={vendor.store_name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                            />
                        </svg>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="p-5">
                {/* Logo and Store Name */}
                <div className="flex items-start gap-3 mb-3">
                    <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-gray-100 shrink-0 border-2 border-white shadow-sm -mt-7">
                        {vendor.logo_url ? (
                            <Image
                                src={vendor.logo_url}
                                alt={vendor.store_name}
                                fill
                                className="object-cover"
                                sizes="56px"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-200">
                                <span className="text-xl font-bold text-gray-400">
                                    {vendor.store_name.charAt(0).toUpperCase()}
                                </span>
                            </div>
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-lg text-gray-900 mb-1 truncate group-hover:text-(--primary) transition-colors">
                            {vendor.store_name}
                        </h3>
                        {vendor.rating_average > 0 && (
                            <div className="flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-yellow-400 fill-current" viewBox="0 0 20 20">
                                    <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                                </svg>
                                <span className="text-sm font-medium text-gray-700">
                                    {vendor.rating_average.toFixed(1)}
                                </span>
                                {vendor.rating_count > 0 && (
                                    <span className="text-xs text-gray-500">({vendor.rating_count})</span>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Description */}
                {vendor.description && <p className="text-sm text-gray-600 line-clamp-2 mb-3">{vendor.description}</p>}

                {/* Location */}
                {location && (
                    <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-3">
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                        </svg>
                        <span className="truncate">{location}</span>
                    </div>
                )}

                {/* Stats */}
                <div className="flex items-center gap-4 pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-1.5">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                            />
                        </svg>
                        <span className="text-xs text-gray-600 font-medium">
                            {(vendor as VendorWithCount).active_product_count ?? vendor.total_products ?? 0} Products
                        </span>
                    </div>
                    {vendor.total_orders > 0 && (
                        <div className="flex items-center gap-1.5">
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            <span className="text-xs text-gray-600 font-medium">{vendor.total_orders} Orders</span>
                        </div>
                    )}
                </div>
            </div>
        </Link>
    );
}
