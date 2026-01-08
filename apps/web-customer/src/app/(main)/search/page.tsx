"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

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

function SearchPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
    const [productSuggestions, setProductSuggestions] = useState<ProductSuggestion[]>([]);
    const [categorySuggestions, setCategorySuggestions] = useState<CategorySuggestion[]>([]);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Focus input on mount
    useEffect(() => {
        searchInputRef.current?.focus();
    }, []);

    // Update search query from URL params
    useEffect(() => {
        const q = searchParams.get("q");
        if (q) {
            setSearchQuery(q);
        }
    }, [searchParams]);

    // Debounced fetch for suggestions
    useEffect(() => {
        if (searchQuery.length < 2) {
            setProductSuggestions([]);
            setCategorySuggestions([]);
            setHasSearched(false);
            return;
        }

        setIsLoadingSuggestions(true);
        const timeoutId = setTimeout(async () => {
            try {
                const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
                const data = await response.json();
                setProductSuggestions(data.products || []);
                setCategorySuggestions(data.categories || []);
                setHasSearched(true);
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
        }
    };

    const handleSuggestionClick = (slug: string) => {
        router.push(`/products/${slug}`);
    };

    const handleCategoryClick = (slug: string) => {
        router.push(`/products?category=${slug}`);
    };

    const handleBack = () => {
        router.back();
    };

    return (
        <div className="min-h-screen bg-white pb-20">
            {/* Search Header - Without duplicate */}
            <div className="sticky top-0 z-40 bg-white border-b border-gray-200 lg:hidden">
                <div className="flex items-center gap-3 px-4 py-3.5">
                    <button
                        onClick={handleBack}
                        className="p-2 -ml-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-full transition-all"
                        aria-label="Go back"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <form onSubmit={handleSearch} className="flex-1 relative">
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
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
                </div>
            </div>

            {/* Search Results */}
            <div className="px-4 py-4">
                {!hasSearched && searchQuery.length < 2 && (
                    <div className="text-center py-12">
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
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                            />
                        </svg>
                        <p className="text-gray-500 text-sm">Start typing to search for products</p>
                    </div>
                )}

                {isLoadingSuggestions && (
                    <div className="text-center py-12">
                        <div className="w-8 h-8 border-2 border-gray-300 border-t-[var(--primary)] rounded-full animate-spin mx-auto"></div>
                        <p className="text-gray-500 text-sm mt-4">Searching...</p>
                    </div>
                )}

                {hasSearched && !isLoadingSuggestions && productSuggestions.length === 0 && categorySuggestions.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-gray-500 text-sm mb-2">No results found for "{searchQuery}"</p>
                        <p className="text-gray-400 text-xs">Try a different search term</p>
                    </div>
                )}

                {/* Categories Section */}
                {categorySuggestions.length > 0 && (
                    <div className="mb-6">
                        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3 px-1">Categories</h3>
                        <div className="space-y-0">
                            {categorySuggestions.map((category) => (
                                <button
                                    key={category.id}
                                    onClick={() => handleCategoryClick(category.slug)}
                                    className="w-full flex items-center gap-3 px-3 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors text-left border-b border-gray-50 last:border-b-0"
                                >
                                    <div className="w-12 h-12 relative rounded overflow-hidden bg-gray-100 flex-shrink-0">
                                        <Image
                                            src={category.image}
                                            alt={category.name}
                                            fill
                                            sizes="48px"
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
                        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3 px-1">Products</h3>
                        <div className="space-y-0">
                            {productSuggestions.map((product) => (
                                <Link
                                    key={product.id}
                                    href={`/products/${product.slug}`}
                                    className="w-full flex items-center gap-3 px-3 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors text-left border-b border-gray-50 last:border-b-0"
                                >
                                    <div className="w-16 h-16 relative rounded overflow-hidden bg-gray-100 flex-shrink-0">
                                        <Image
                                            src={product.image}
                                            alt={product.name}
                                            fill
                                            sizes="64px"
                                            className="object-cover"
                                        />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-gray-900 text-sm truncate mb-1">{product.name}</p>
                                        <p className="text-sm text-[var(--primary)] font-semibold">
                                            ₹{product.price.toLocaleString()}
                                        </p>
                                    </div>
                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function SearchPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-white pb-20 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-gray-300 border-t-[var(--primary)] rounded-full animate-spin"></div>
            </div>
        }>
            <SearchPageContent />
        </Suspense>
    );
}
