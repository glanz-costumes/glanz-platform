"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function FilterSidebarContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [priceRange, setPriceRange] = useState([0, 10000]);

    // Mock categories matching existing ones
    const categories = ["Summer Collection", "Winter Wear", "Accessories", "Footwear", "Activewear", "Formal Wear"];

    return (
        <div className="w-full bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-gray-900">Filters</h3>
                <button className="text-sm text-[var(--primary)] hover:underline">Clear All</button>
            </div>

            {/* Categories */}
            <div className="mb-8">
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Categories</h4>
                <div className="space-y-3">
                    {categories.map((cat) => (
                        <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                            <div className="relative flex items-center">
                                <input
                                    type="checkbox"
                                    className="peer h-5 w-5 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]/20 transition-all"
                                />
                            </div>
                            <span className="text-gray-600 group-hover:text-[var(--primary)] transition-colors">{cat}</span>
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
                        value={priceRange[1]}
                        onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[var(--primary)]"
                    />
                    <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>₹{priceRange[0]}</span>
                        <span>₹{priceRange[1].toLocaleString()}+</span>
                    </div>
                </div>
            </div>

            {/* Availability */}
            <div>
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Availability</h4>
                <label className="flex items-center gap-3 cursor-pointer group">
                    <input type="checkbox" className="peer h-5 w-5 rounded border-gray-300 text-[var(--primary)]" />
                    <span className="text-gray-600 group-hover:text-[var(--primary)] transition-colors">In Stock Only</span>
                </label>
            </div>
        </div>
    );
}

// Wrapper component with Suspense boundary
export function FilterSidebar() {
    return (
        <Suspense fallback={<FilterSidebarSkeleton />}>
            <FilterSidebarContent />
        </Suspense>
    );
}

// Loading skeleton
function FilterSidebarSkeleton() {
    return (
        <div className="w-full bg-white rounded-2xl border border-gray-100 p-6 animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-24 mb-6"></div>
            <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-5 bg-gray-200 rounded w-full"></div>
                ))}
            </div>
        </div>
    );
}

