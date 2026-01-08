"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/stores/use-cart-store";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { toast } from "sonner";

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

export function Header() {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    const signOutMutation = useSignOut();
    const cartItemCount = useCartStore((state) => state.items.length);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [productSuggestions, setProductSuggestions] = useState<ProductSuggestion[]>([]);
    const [categorySuggestions, setCategorySuggestions] = useState<CategorySuggestion[]>([]);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [showAccountMenu, setShowAccountMenu] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const accountMenuRef = useRef<HTMLDivElement>(null);

    // Focus input when search opens
    useEffect(() => {
        if (isSearchOpen && searchInputRef.current) {
            searchInputRef.current.focus();
        }
    }, [isSearchOpen]);

    // Close search bar when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
                setIsSearchOpen(false);
            }
            if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
                setShowAccountMenu(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Handle sign out
    const handleSignOut = useCallback(() => {
        signOutMutation.mutate(undefined, {
            onSuccess: () => {
                toast.success("Signed out successfully");
                setShowAccountMenu(false);
                router.push("/");
            },
            onError: (error: any) => {
                toast.error(error.message || "Failed to sign out");
            },
        });
    }, [signOutMutation, router]);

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
        }, 500); // 500ms debounce

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    // Handle search submission
    const handleSearch = useCallback(
        (e?: React.FormEvent) => {
            e?.preventDefault();
            if (searchQuery.trim()) {
                setShowSuggestions(false);
                setIsSearchOpen(false);
                router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
            }
        },
        [searchQuery, router]
    );

    // Handle suggestion click
    const handleSuggestionClick = useCallback(
        (slug: string) => {
            setShowSuggestions(false);
            setIsSearchOpen(false);
            setSearchQuery("");
            router.push(`/products/${slug}`);
        },
        [router]
    );

    // Handle category click
    const handleCategoryClick = useCallback(
        (slug: string) => {
            setShowSuggestions(false);
            setIsSearchOpen(false);
            setSearchQuery("");
            router.push(`/products?category=${slug}`);
        },
        [router]
    );

    // Handle key down for search input
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === "Escape") {
            setIsSearchOpen(false);
            setShowSuggestions(false);
        }
    }, []);

    return (
        <>
            {/* Announcement Bar */}
            <div className="bg-[var(--primary)] text-white text-xs font-bold tracking-widest uppercase text-center py-2 relative overflow-hidden">
                <div className="relative z-10">Free Shipping on Orders Over ₹1999 </div>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent w-1/2 h-full -skew-x-12 animate-[shimmer_3s_infinite] translate-x-[-150%]"></div>
            </div>

            <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-gray-100 transition-all duration-300 shadow-sm">
                <div className="container mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2 md:gap-3 group">
                        <div className="relative w-10 h-10 md:w-12 md:h-12 flex-shrink-0">
                            <Image 
                                src="/logo.svg" 
                                alt="Logo" 
                                fill
                                className="bg-transparent object-contain"
                                sizes="(max-width: 768px) 40px, 48px"
                            />
                        </div>
                        <span className="font-bold text-xl md:text-2xl tracking-tighter text-[var(--primary)] transition-colors whitespace-nowrap">
                            Glanz
                        </span>
                    </Link>

                    {/* Right Actions */}
                    <div className="flex items-center gap-1 sm:gap-2">
                        {/* Search Toggle */}
                        <button
                            onClick={() => setIsSearchOpen(!isSearchOpen)}
                            className="p-2.5 sm:p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200 cursor-pointer"
                            aria-label="Search"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                                />
                            </svg>
                        </button>

                        {/* Wishlist */}
                        <Link
                            href="/wishlist"
                            className="p-2.5 sm:p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200 relative group"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                                />
                            </svg>
                            {/* Wishlist count badge will be added when wishlist store is implemented */}
                        </Link>

                        {/* Cart */}
                        <Link
                            href="/cart"
                            className="p-2.5 sm:p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200 relative group"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                />
                            </svg>
                            {cartItemCount > 0 && (
                                <span className="absolute top-1 right-1 w-4 h-4 flex items-center justify-center bg-[var(--secondary)] text-white text-[10px] font-bold rounded-full ring-2 ring-white group-hover:scale-110 transition-transform">
                                    {cartItemCount > 99 ? "99+" : cartItemCount}
                                </span>
                            )}
                        </Link>

                        {/* Account */}
                        <div ref={accountMenuRef} className="relative">
                            <button
                                onClick={() => {
                                    if (!authLoading && !user) {
                                        router.push("/auth/signin?redirect=/account");
                                    } else {
                                        setShowAccountMenu(!showAccountMenu);
                                    }
                                }}
                                className="p-2.5 sm:p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200 relative"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={1.5}
                                        d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                                    />
                                </svg>
                            </button>

                            {/* Account Dropdown Menu */}
                            {user && showAccountMenu && (
                                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                                    <div className="p-2">
                                        <div className="px-3 py-2 border-b border-gray-100">
                                            <p className="text-sm font-semibold text-gray-900 truncate">
                                                {user.fullName || user.email}
                                            </p>
                                            <p className="text-xs text-gray-500 truncate">{user.email}</p>
                                        </div>
                                        <Link
                                            href="/account"
                                            onClick={() => setShowAccountMenu(false)}
                                            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={1.5}
                                                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                                />
                                            </svg>
                                            My Account
                                        </Link>
                                        <Link
                                            href="/orders"
                                            onClick={() => setShowAccountMenu(false)}
                                            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={1.5}
                                                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                                                />
                                            </svg>
                                            My Orders
                                        </Link>
                                        <button
                                            onClick={handleSignOut}
                                            disabled={signOutMutation.isPending}
                                            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={1.5}
                                                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                                                />
                                            </svg>
                                            {signOutMutation.isPending ? "Signing out..." : "Sign Out"}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Search Bar (Expandable) */}
                <div
                    className={`
                absolute top-full left-0 w-full bg-white/95 backdrop-blur-md border-b transform transition-all duration-300 origin-top
                ${isSearchOpen ? "opacity-100 scale-y-100" : "opacity-0 scale-y-0 pointer-events-none"}
            `}
                >
                    <div ref={searchContainerRef} className="container mx-auto max-w-3xl py-6 px-4">
                        <form onSubmit={handleSearch} className="relative group">
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onFocus={() =>
                                    (productSuggestions.length > 0 || categorySuggestions.length > 0) &&
                                    setShowSuggestions(true)
                                }
                                placeholder="Search for products..."
                                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-transparent rounded-2xl text-lg outline-none focus:bg-white focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all placeholder:text-gray-400"
                            />
                            <svg
                                className="w-6 h-6 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[var(--primary)] transition-colors"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                                />
                            </svg>

                            {/* Loading indicator */}
                            {isLoadingSuggestions && (
                                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                    <div className="w-5 h-5 border-2 border-gray-300 border-t-[var(--primary)] rounded-full animate-spin"></div>
                                </div>
                            )}

                            {/* Search Suggestions Dropdown */}
                            {showSuggestions && (productSuggestions.length > 0 || categorySuggestions.length > 0) && (
                                <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
                                    {/* Categories Section */}
                                    {categorySuggestions.length > 0 && (
                                        <div className="p-2 border-b border-gray-100">
                                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 py-1">
                                                Categories
                                            </p>
                                            {categorySuggestions.map((category) => (
                                                <button
                                                    key={category.id}
                                                    onClick={() => handleCategoryClick(category.slug)}
                                                    className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer text-left"
                                                >
                                                    <div className="w-10 h-10 relative rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                                        <Image
                                                            src={category.image}
                                                            alt={category.name}
                                                            fill
                                                            className="object-cover"
                                                        />
                                                    </div>
                                                    <p className="font-medium text-gray-900">{category.name}</p>
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {/* Products Section */}
                                    {productSuggestions.length > 0 && (
                                        <div className="p-2">
                                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 py-1">
                                                Products
                                            </p>
                                            {productSuggestions.map((product) => (
                                                <button
                                                    key={product.id}
                                                    onClick={() => handleSuggestionClick(product.slug)}
                                                    className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer text-left"
                                                >
                                                    <div className="w-10 h-10 relative rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                                        <Image
                                                            src={product.image}
                                                            alt={product.name}
                                                            fill
                                                            className="object-cover"
                                                        />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium text-gray-900 truncate">{product.name}</p>
                                                        <p className="text-sm text-[var(--primary)] font-semibold">
                                                            ₹{product.price.toLocaleString()}
                                                        </p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* No results message */}
                            {showSuggestions &&
                                !isLoadingSuggestions &&
                                searchQuery.length >= 2 &&
                                productSuggestions.length === 0 &&
                                categorySuggestions.length === 0 && (
                                    <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 p-6 text-center z-50">
                                        <p className="text-gray-500">No results found for &quot;{searchQuery}&quot;</p>
                                        <button
                                            onClick={() => handleSearch()}
                                            className="mt-3 text-sm font-medium text-[var(--primary)] hover:underline cursor-pointer"
                                        >
                                            Search anyway
                                        </button>
                                    </div>
                                )}
                        </form>
                    </div>
                </div>
            </header>
        </>
    );
}
