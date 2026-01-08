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
        <div ref={searchContainerRef} className="relative bg-white px-4 py-3 border-b border-gray-200">
            <form onSubmit={handleSearch} className="relative">
                <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() =>
                        (productSuggestions.length > 0 || categorySuggestions.length > 0) && setShowSuggestions(true)
                    }
                    placeholder="Search for costumes, categories, and more..."
                    className="w-full pl-12 pr-12 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-full text-sm outline-none focus:bg-white focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 transition-all placeholder:text-gray-400 shadow-sm"
                />
                <svg
                    className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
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
                {searchQuery && (
                    <button
                        type="button"
                        onClick={() => {
                            setSearchQuery("");
                            setShowSuggestions(false);
                            searchInputRef.current?.focus();
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100"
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
                {isLoadingSuggestions && (
                    <div className="absolute right-12 top-1/2 -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-gray-300 border-t-[var(--primary)] rounded-full animate-spin"></div>
                    </div>
                )}
            </form>

            {/* Search Suggestions Dropdown */}
            {showSuggestions && (productSuggestions.length > 0 || categorySuggestions.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-50 max-h-[400px] overflow-y-auto">
                    {/* Categories Section */}
                    {categorySuggestions.length > 0 && (
                        <div className="p-2 border-b border-gray-100">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 py-1.5">
                                Categories
                            </p>
                            <div className="space-y-1">
                                {categorySuggestions.map((category) => (
                                    <button
                                        key={category.id}
                                        onClick={() => handleCategoryClick(category.slug)}
                                        className="w-full flex items-center gap-2 px-2 py-2 hover:bg-gray-50 rounded transition-colors text-left"
                                    >
                                        <div className="w-8 h-8 relative rounded overflow-hidden bg-gray-100 flex-shrink-0">
                                            <Image
                                                src={category.image}
                                                alt={category.name}
                                                fill
                                                sizes="32px"
                                                className="object-cover"
                                            />
                                        </div>
                                        <p className="font-medium text-gray-900 text-sm">{category.name}</p>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Products Section */}
                    {productSuggestions.length > 0 && (
                        <div className="p-2">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 py-1.5">
                                Products
                            </p>
                            <div className="space-y-1">
                                {productSuggestions.map((product) => (
                                    <button
                                        key={product.id}
                                        onClick={() => handleSuggestionClick(product.slug)}
                                        className="w-full flex items-center gap-2 px-2 py-2 hover:bg-gray-50 rounded transition-colors text-left"
                                    >
                                        <div className="w-10 h-10 relative rounded overflow-hidden bg-gray-100 flex-shrink-0">
                                            <Image
                                                src={product.image}
                                                alt={product.name}
                                                fill
                                                sizes="40px"
                                                className="object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-gray-900 text-sm truncate">{product.name}</p>
                                            <p className="text-xs text-[var(--primary)] font-semibold">
                                                ₹{product.price.toLocaleString()}
                                            </p>
                                        </div>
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
