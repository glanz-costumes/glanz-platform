"use client";

import { useFilterStore } from "@/stores/use-filter-store";

export function FilterSidebar() {
    const { selectedCategories, priceRange, inStockOnly, toggleCategory, setPriceRange, setInStockOnly, resetFilters } =
        useFilterStore();

    // Mock categories matching existing ones
    // In a real app, these should come from props or a query
    const categories = ["Summer Collection", "Winter Wear", "Accessories", "Footwear", "Activewear", "Formal Wear"];

    return (
        <div className="w-full bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-gray-900">Filters</h3>
                <button onClick={resetFilters} className="text-sm text-[var(--primary)] hover:underline">
                    Clear All
                </button>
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
                                    checked={selectedCategories.includes(cat)}
                                    onChange={() => toggleCategory(cat)}
                                    className="peer h-5 w-5 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]/20 transition-all"
                                />
                            </div>
                            <span
                                className={`transition-colors ${selectedCategories.includes(cat) ? "text-[var(--primary)] font-medium" : "text-gray-600 group-hover:text-[var(--primary)]"}`}
                            >
                                {cat}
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
                        <span>₹{priceRange[1].toLocaleString()}+</span>
                    </div>
                </div>
            </div>

            {/* Availability */}
            <div>
                <h4 className="font-semibold text-sm text-gray-900 mb-4 uppercase tracking-wide">Availability</h4>
                <label className="flex items-center gap-3 cursor-pointer group">
                    <input
                        type="checkbox"
                        checked={inStockOnly}
                        onChange={(e) => setInStockOnly(e.target.checked)}
                        className="peer h-5 w-5 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]/20 transition-all"
                    />
                    <span className="text-gray-600 group-hover:text-[var(--primary)] transition-colors">In Stock Only</span>
                </label>
            </div>
        </div>
    );
}
