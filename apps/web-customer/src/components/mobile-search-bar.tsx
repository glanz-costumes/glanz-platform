"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface ProductSuggestion {
    id: string;
    name: string;
    slug: string;
    image: string;
    price: number;
}

interface CategorySuggestion {
    id: string;
    name: string;
    slug: string;
    image: string;
}

export function MobileSearchBar() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [productSuggestions, setProductSuggestions] = useState<ProductSuggestion[]>([]);
    const [categorySuggestions, setCategorySuggestions] = useState<CategorySuggestion[]>([]);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);

    // Close suggestions when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Debounced fetch for suggestions
    useEffect(() => {
        if (searchQuery.length < 2) {
            setProductSuggestions([]);
            setCategorySuggestions([]);
            setShowSuggestions(false);
            return;
        }

        setIsLoadingSuggestions(true);
        const timeoutId = setTimeout(async () => {
            try {
                const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
                const data = await response.json();
                setProductSuggestions(data.products || []);
                setCategorySuggestions(data.categories || []);
                setShowSuggestions(true);
            } catch (error) {
                console.error("Error fetching suggestions:", error);
                setProductSuggestions([]);
                setCategorySuggestions([]);
            } finally {
                setIsLoadingSuggestions(false);
            }
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
            setShowSuggestions(false);
        }
    };

    const handleSuggestionClick = (slug: string) => {
        router.push(`/products/${slug}`);
        setShowSuggestions(false);
        setSearchQuery("");
    };

    const handleCategoryClick = (slug: string) => {
        router.push(`/products?category=${slug}`);
        setShowSuggestions(false);
        setSearchQuery("");
    };

    return (
        <div ref={searchContainerRef} className="relative bg-white px-3 py-2.5 border-b border-gray-100">
            <form onSubmit={handleSearch} className="relative">
                <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() =>
                        (productSuggestions.length > 0 || categorySuggestions.length > 0) && setShowSuggestions(true)
                    }
                    placeholder="Search for products..."
                    className="w-full pl-10 pr-10 py-2.5 bg-gray-100 border-0 rounded-md text-sm outline-none focus:bg-white focus:ring-1 focus:ring-gray-300 transition-all placeholder:text-gray-500"
                />
                <svg
                    className="w-4.5 h-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                    />
                </svg>
                {isLoadingSuggestions && (
                    <div className="absolute right-10 top-1/2 -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-gray-400 border-t-gray-600 rounded-full animate-spin"></div>
                    </div>
                )}
                {searchQuery && !isLoadingSuggestions && (
                    <button
                        type="button"
                        onClick={() => {
                            setSearchQuery("");
                            setShowSuggestions(false);
                            searchInputRef.current?.focus();
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-700 transition-colors"
                        aria-label="Clear search"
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
            </form>

            {/* Search Suggestions Dropdown - Lifestyle Style */}
            {showSuggestions && (productSuggestions.length > 0 || categorySuggestions.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-0.5 bg-white shadow-lg border-t border-gray-200 overflow-hidden z-50 max-h-[calc(100vh-200px)] overflow-y-auto">
                    {/* Categories Section */}
                    {categorySuggestions.length > 0 && (
                        <div className="border-b border-gray-100">
                            <div className="px-3 py-2 bg-gray-50">
                                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                    Categories
                                </p>
                            </div>
                            <div>
                                {categorySuggestions.map((category) => (
                                    <button
                                        key={category.id}
                                        onClick={() => handleCategoryClick(category.slug)}
                                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 active:bg-gray-100 transition-colors text-left border-b border-gray-50 last:border-b-0"
                                    >
                                        <div className="w-10 h-10 relative rounded overflow-hidden bg-gray-100 flex-shrink-0">
                                            <Image
                                                src={category.image}
                                                alt={category.name}
                                                fill
                                                sizes="40px"
                                                className="object-cover"
                                            />
                                        </div>
                                        <p className="font-medium text-gray-900 text-sm flex-1">{category.name}</p>
                                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Products Section */}
                    {productSuggestions.length > 0 && (
                        <div>
                            <div className="px-3 py-2 bg-gray-50">
                                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                    Products
                                </p>
                            </div>
                            <div>
                                {productSuggestions.map((product) => (
                                    <button
                                        key={product.id}
                                        onClick={() => handleSuggestionClick(product.slug)}
                                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 active:bg-gray-100 transition-colors text-left border-b border-gray-50 last:border-b-0"
                                    >
                                        <div className="w-12 h-12 relative rounded overflow-hidden bg-gray-100 flex-shrink-0">
                                            <Image
                                                src={product.image}
                                                alt={product.name}
                                                fill
                                                sizes="48px"
                                                className="object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-gray-900 text-sm truncate mb-0.5">{product.name}</p>
                                            <p className="text-xs text-gray-600 font-medium">
                                                ₹{product.price.toLocaleString()}
                                            </p>
                                        </div>
                                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
