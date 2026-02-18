"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { secureStorage } from "@/lib/secure-storage";

export interface ProductSuggestion {
    id: string;
    name: string;
    slug: string;
    image: string;
    price: number;
}

export interface CategorySuggestion {
    id: string;
    name: string;
    slug: string;
    image: string;
}

interface SearchBarProps {
    className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [productSuggestions, setProductSuggestions] = useState<ProductSuggestion[]>([]);
    const [categorySuggestions, setCategorySuggestions] = useState<CategorySuggestion[]>([]);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);

    // Load recent searches from secure storage
    useEffect(() => {
        const stored = secureStorage.getItem("recent_searches");
        if (stored) {
            try {
                setRecentSearches(JSON.parse(stored));
            } catch (e) {
                console.error("Error parsing recent searches", e);
            }
        }
    }, []);

    const saveSearch = useCallback((query: string) => {
        const trimmed = query.trim();
        if (!trimmed) return;

        setRecentSearches(prev => {
            const filtered = prev.filter(s => s.toLowerCase() !== trimmed.toLowerCase());
            const updated = [trimmed, ...filtered].slice(0, 5);
            secureStorage.setItem("recent_searches", JSON.stringify(updated));
            return updated;
        });
    }, []);

    // Close menus when clicking outside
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

    // Handle search submission
    const handleSearch = useCallback(
        (e?: React.FormEvent) => {
            e?.preventDefault();
            if (searchQuery.trim()) {
                setShowSuggestions(false);
                saveSearch(searchQuery.trim());
                router.push(`/products?include_out_of_stock=true&search=${encodeURIComponent(searchQuery.trim())}`);
                setSearchQuery("");
                searchInputRef.current?.blur();
            }
        },
        [searchQuery, router, saveSearch],
    );

    // Handle suggestion click
    const handleSuggestionClick = useCallback(
        (slug: string) => {
            setShowSuggestions(false);
            setSearchQuery("");
            router.push(`/products/${slug}`);
        },
        [router],
    );

    // Handle category click
    const handleCategoryClick = useCallback(
        (slug: string) => {
            setShowSuggestions(false);
            setSearchQuery("");
            router.push(`/products?category=${slug}`);
        },
        [router],
    );

    // Handle key down for search input
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === "Escape") {
            setShowSuggestions(false);
            setSearchQuery("");
            searchInputRef.current?.blur();
        }
    }, []);

    // Global keyboard shortcut listener (Cmd/Ctrl + K)
    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
        };
        window.addEventListener("keydown", handleGlobalKeyDown);
        return () => window.removeEventListener("keydown", handleGlobalKeyDown);
    }, []);

    return (
        <div ref={searchContainerRef} className={className}>
            <form onSubmit={handleSearch} className="relative">
                <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setShowSuggestions(true)}
                    placeholder="Search for costumes, accessories..."
                    className="w-full pl-12 pr-10 py-2.5 border border-gray-300 bg-white rounded-xl text-base sm:text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-gray-500 shadow-sm"
                />
                <svg
                    className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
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
                        <div className="flex gap-1">
                            <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-pulse"></div>
                            <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                            <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                        </div>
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
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label="Clear search"
                    >
                        <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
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

            {/* Suggestions Dropdown */}
            {showSuggestions && (productSuggestions.length > 0 || categorySuggestions.length > 0 || (searchQuery.length === 0 && recentSearches.length > 0)) && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-background rounded-lg shadow-lg border border-gray-200 overflow-hidden z-50 max-h-[500px] overflow-y-auto">
                    {searchQuery.length === 0 && recentSearches.length > 0 && (
                        <div className="p-3 border-b border-gray-100">
                            <div className="flex items-center justify-between px-2 py-1.5 mb-1">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Recent Searches
                                </p>
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setRecentSearches([]);
                                        localStorage.removeItem("recent_searches");
                                    }}
                                    className="text-[10px] font-bold text-primary hover:underline"
                                >
                                    CLEAR
                                </button>
                            </div>
                            <div className="space-y-0">
                                {recentSearches.map((term, i) => (
                                    <button
                                        key={i}
                                        onClick={() => {
                                            setSearchQuery(term);
                                            saveSearch(term);
                                            router.push(`/products?include_out_of_stock=true&search=${encodeURIComponent(term)}`);
                                            setShowSuggestions(false);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-2 py-2 rounded hover:bg-gray-50 transition-colors cursor-pointer text-left"
                                    >
                                        <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <p className="text-sm text-gray-700">{term}</p>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    {categorySuggestions.length > 0 && (
                        <div className="p-3 border-b border-gray-100">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 py-1.5 mb-1">
                                Categories
                            </p>
                            <div className="space-y-0">
                                {categorySuggestions.map((category) => (
                                    <button
                                        key={category.id}
                                        onClick={() => handleCategoryClick(category.slug)}
                                        className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl hover:bg-primary/5 transition-all cursor-pointer text-left group"
                                    >
                                        <div className="w-10 h-10 relative rounded-lg overflow-hidden shrink-0 border border-gray-100 shadow-sm group-hover:scale-105 transition-transform">
                                            <Image
                                                src={category.image || "https://images.unsplash.com/photo-1523381210434-271e8be1f52b"}
                                                alt={category.name}
                                                fill
                                                sizes="40px"
                                                className="object-cover"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-bold text-gray-900 text-sm group-hover:text-primary transition-colors">
                                                {category.name}
                                            </p>
                                            <p className="text-[10px] text-gray-400 font-medium tracking-wide uppercase">Category</p>
                                        </div>
                                        <svg className="w-4 h-4 text-gray-300 group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    {productSuggestions.length > 0 && (
                        <div className="p-3">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 py-1.5 mb-1">
                                Products
                            </p>
                            <div className="space-y-0">
                                {productSuggestions.map((product) => (
                                    <button
                                        key={product.id}
                                        onClick={() => handleSuggestionClick(product.slug)}
                                        className="w-full flex items-center gap-4 px-3 py-2.5 rounded-xl hover:bg-primary/5 transition-all cursor-pointer text-left group"
                                    >
                                        <div className="w-14 h-16 relative rounded-lg overflow-hidden shrink-0 border border-gray-100 shadow-sm group-hover:scale-105 transition-transform duration-300">
                                            <Image
                                                src={product.image}
                                                alt={product.name}
                                                fill
                                                sizes="56px"
                                                className="object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-gray-900 text-sm truncate group-hover:text-primary transition-colors">
                                                {product.name}
                                            </p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <p className="text-sm text-primary font-black">
                                                    ₹{product.price.toLocaleString()}
                                                </p>
                                                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest px-1.5 py-0.5 bg-gray-50 rounded">In Stock</span>
                                            </div>
                                        </div>
                                        <svg className="w-4 h-4 text-gray-300 group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
