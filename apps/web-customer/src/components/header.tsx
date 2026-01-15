"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { toast } from "sonner";
import { SignOutConfirmationModal } from "@/components/sign-out-confirmation-modal";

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
    const pathname = usePathname();
    const { user, isLoading: authLoading } = useAuth();
    const signOutMutation = useSignOut();
    const cartItemCount = useCartStore((state) => state.items.length);
    const wishlistItemCount = useWishlistStore((state) => state.items.length);
    const isSearchPage = pathname === "/search";
    const [searchQuery, setSearchQuery] = useState("");
    const [productSuggestions, setProductSuggestions] = useState<ProductSuggestion[]>([]);
    const [categorySuggestions, setCategorySuggestions] = useState<CategorySuggestion[]>([]);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [showAccountMenu, setShowAccountMenu] = useState(false);
    const [showSignOutModal, setShowSignOutModal] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const accountMenuRef = useRef<HTMLDivElement>(null);

    // Handle scroll for header shadow
    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 10);
        };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Close menus when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
            if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
                setShowAccountMenu(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Fetch wishlist and cart on load/auth change
    const fetchWishlist = useWishlistStore((state) => state.fetchWishlist);
    const mergeLocalCart = useCartStore((state) => state.mergeLocalWithRemote);

    useEffect(() => {
        if (user) {
            fetchWishlist();
            mergeLocalCart();
        }
    }, [user, fetchWishlist, mergeLocalCart]);

    // Handle sign out
    const handleSignOut = useCallback(() => {
        signOutMutation.mutate(undefined, {
            onSuccess: () => {
                toast.success("Signed out successfully");
                setShowAccountMenu(false);
                setShowSignOutModal(false);
                router.push("/");
            },
            onError: (error: unknown) => {
                const errorMessage = error instanceof Error ? error.message : "Failed to sign out";
                toast.error(errorMessage);
                setShowSignOutModal(false);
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
        }, 300); // Faster response for premium feel

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    // Handle search submission
    const handleSearch = useCallback(
        (e?: React.FormEvent) => {
            e?.preventDefault();
            if (searchQuery.trim()) {
                setShowSuggestions(false);
                router.push(`/products?include_out_of_stock=true&search=${encodeURIComponent(searchQuery.trim())}`);
                setSearchQuery("");
            }
        },
        [searchQuery, router]
    );

    // Handle suggestion click
    const handleSuggestionClick = useCallback(
        (slug: string) => {
            setShowSuggestions(false);
            setSearchQuery("");
            router.push(`/products/${slug}`);
        },
        [router]
    );

    // Handle category click
    const handleCategoryClick = useCallback(
        (slug: string) => {
            setShowSuggestions(false);
            setSearchQuery("");
            router.push(`/products?category=${slug}`);
        },
        [router]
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
        <>
            {/* Announcement Bar - Mobile Only */}
            <div className="lg:hidden bg-primary text-white text-xs font-semibold tracking-wider uppercase text-center py-2.5 relative overflow-hidden">
                <div className="relative z-10">Free Shipping on Orders Over ₹1999</div>
                <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent w-1/2 h-full -skew-x-12 animate-[shimmer_3s_infinite] translate-x-[-150%]"></div>
            </div>

            {/* Main Header */}
            <header
                className={`sticky top-0 z-50 w-full bg-white transition-all duration-300 ${
                    isScrolled ? "shadow-md border-b border-gray-200" : "shadow-sm"
                }`}
            >
                {/* Mobile Header - Hidden on search page */}
                {!isSearchPage && (
                    <div className="lg:hidden bg-white">
                        <div className="flex items-center justify-between px-4 py-3.5 h-14">
                            {/* Left: Logo/Text */}
                            <Link href="/" className="flex items-center gap-2 group shrink-0">
                                <div className="relative w-9 h-9 shrink-0">
                                    <Image
                                        src="/logo.svg"
                                        alt="Glanz"
                                        fill
                                        className="bg-transparent object-contain"
                                        sizes="36px"
                                        priority
                                    />
                                </div>
                                <span className="font-bold text-xl tracking-tight text-(--primary) transition-colors whitespace-nowrap">
                                    Glanz
                                </span>
                            </Link>

                            {/* Right: Action Icons */}
                            <div className="flex items-center gap-2">
                                {/* Search Icon - Opens Search Page */}
                                <Link
                                    href="/search"
                                    className="p-2.5 text-gray-700 hover:text-(--primary) hover:bg-gray-50 rounded-full transition-all duration-200"
                                    aria-label="Search"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                        />
                                    </svg>
                                </Link>

                                {/* Wishlist */}
                                <Link
                                    href="/wishlist"
                                    className="p-2.5 text-gray-700 hover:text-(--primary) hover:bg-gray-50 rounded-full transition-all duration-200 relative"
                                    aria-label="Wishlist"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                                        />
                                    </svg>
                                    {wishlistItemCount > 0 && (
                                        <span className="absolute top-1 right-1 w-3.5 h-3.5 flex items-center justify-center bg-secondary text-white text-[8px] font-bold rounded-full ring-2 ring-white min-w-[14px]">
                                            {wishlistItemCount > 99 ? "99+" : wishlistItemCount}
                                        </span>
                                    )}
                                </Link>

                                {/* Cart */}
                                <Link
                                    href="/cart"
                                    className="p-2.5 text-gray-700 hover:text-(--primary) hover:bg-gray-50 rounded-full transition-all duration-200 relative"
                                    aria-label="Shopping Cart"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                        />
                                    </svg>
                                    {cartItemCount > 0 && (
                                        <span className="absolute top-1 right-1 w-3.5 h-3.5 flex items-center justify-center bg-secondary text-white text-[8px] font-bold rounded-full ring-2 ring-white min-w-[14px]">
                                            {cartItemCount > 99 ? "99+" : cartItemCount}
                                        </span>
                                    )}
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* Desktop Header - Old Premium Design */}
                <div className="hidden lg:block container mx-auto px-4 lg:px-6">
                    {/* Top Bar - Logo on Left, Search & Actions on Right */}
                    <div className="flex items-center justify-between gap-4 lg:gap-6 py-4">
                        {/* Logo - Left Side */}
                        <Link href="/" className="flex items-center gap-2 lg:gap-3 group shrink-0">
                            <div className="relative w-10 h-10 lg:w-12 lg:h-12 shrink-0">
                                <Image
                                    src="/logo.svg"
                                    alt="Glanz Costumes"
                                    fill
                                    className="bg-transparent object-contain"
                                    sizes="(max-width: 1024px) 40px, 48px"
                                    priority
                                />
                            </div>
                            <span className="font-bold text-xl lg:text-2xl tracking-tight text-(--primary) transition-colors whitespace-nowrap">
                                Glanz
                            </span>
                        </Link>

                        {/* Right Side - Search & Actions */}
                        <div className="flex items-center gap-3 lg:gap-4 flex-1 justify-end max-w-4xl">
                            {/* Search Bar - Professional & Simple */}
                            <div ref={searchContainerRef} className="flex-1 max-w-md relative">
                                <form onSubmit={handleSearch} className="relative">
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
                                        placeholder="Search..."
                                        className="w-full pl-11 pr-10 py-2.5 bg-gray-50 border border-gray-300 rounded-md text-sm outline-none focus:bg-white focus:border-(--primary) focus:ring-1 focus:ring-(--primary) transition-all placeholder:text-gray-400"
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
                                            <div className="w-4 h-4 border-2 border-gray-300 border-t-(--primary) rounded-full animate-spin"></div>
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
                                {/* Search Suggestions Dropdown - Clean & Professional */}
                                {showSuggestions && (productSuggestions.length > 0 || categorySuggestions.length > 0) && (
                                    <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-50 max-h-[500px] overflow-y-auto">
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
                                                            className="w-full flex items-center gap-2.5 px-2 py-2 hover:bg-gray-50 rounded transition-colors cursor-pointer text-left"
                                                        >
                                                            <div className="w-8 h-8 relative rounded overflow-hidden bg-gray-100 shrink-0">
                                                                <Image
                                                                    src={category.image}
                                                                    alt={category.name}
                                                                    fill
                                                                    sizes="32px"
                                                                    className="object-cover"
                                                                />
                                                            </div>
                                                            <p className="font-medium text-gray-900 text-sm">
                                                                {category.name}
                                                            </p>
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
                                                            className="w-full flex items-center gap-3 px-2 py-2 hover:bg-gray-50 rounded transition-colors cursor-pointer text-left"
                                                        >
                                                            <div className="w-12 h-12 relative rounded overflow-hidden bg-gray-100 shrink-0">
                                                                <Image
                                                                    src={product.image}
                                                                    alt={product.name}
                                                                    fill
                                                                    sizes="48px"
                                                                    className="object-cover"
                                                                />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="font-medium text-gray-900 text-sm truncate">
                                                                    {product.name}
                                                                </p>
                                                                <p className="text-xs text-(--primary) font-semibold mt-0.5">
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

                            {/* Right Actions */}
                            <div className="flex items-center gap-2 lg:gap-3 shrink-0">
                                {/* Shops */}
                                <Link
                                    href="/vendors"
                                    className="flex items-center gap-1.5 px-3 py-2 text-gray-600 hover:text-(--primary) hover:bg-gray-50 rounded-full transition-all duration-200"
                                    aria-label="Shops"
                                >
                                    {/* <svg
                                        className="w-5 h-5 lg:w-6 lg:h-6"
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
                                    </svg> */}
                                    <span className="text-sm font-medium hidden xl:inline">Shops</span>
                                </Link>

                                {/* Wishlist */}
                                <Link
                                    href="/wishlist"
                                    className="p-2.5 text-gray-600 hover:text-(--primary) hover:bg-gray-50 rounded-full transition-all duration-200 relative group"
                                    aria-label="Wishlist"
                                >
                                    <svg
                                        className="w-5 h-5 lg:w-6 lg:h-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={1.5}
                                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                                        />
                                    </svg>
                                    {wishlistItemCount > 0 && (
                                        <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center bg-secondary text-white text-[10px] font-bold rounded-full ring-2 ring-white">
                                            {wishlistItemCount > 99 ? "99+" : wishlistItemCount}
                                        </span>
                                    )}
                                </Link>

                                {/* Cart */}
                                <Link
                                    href="/cart"
                                    className="p-2.5 text-gray-600 hover:text-(--primary) hover:bg-gray-50 rounded-full transition-all duration-200 relative group"
                                    aria-label="Shopping Cart"
                                >
                                    <svg
                                        className="w-5 h-5 lg:w-6 lg:h-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={1.5}
                                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                        />
                                    </svg>
                                    {cartItemCount > 0 && (
                                        <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center bg-secondary text-white text-[10px] font-bold rounded-full ring-2 ring-white">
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
                                        className="p-2.5 text-gray-600 hover:text-(--primary) hover:bg-gray-50 rounded-full transition-all duration-200 cursor-pointer"
                                        aria-label="Account"
                                    >
                                        <svg
                                            className="w-5 h-5 lg:w-6 lg:h-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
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
                                        <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50">
                                            <div className="p-2">
                                                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
                                                    <p className="text-sm font-semibold text-gray-900 truncate">
                                                        {user.fullName || user.email}
                                                    </p>
                                                    <p className="text-xs text-gray-500 truncate mt-0.5">{user.email}</p>
                                                </div>
                                                <Link
                                                    href="/account"
                                                    onClick={() => setShowAccountMenu(false)}
                                                    className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                                                >
                                                    <svg
                                                        className="w-4 h-4"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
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
                                                    className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                                                >
                                                    <svg
                                                        className="w-4 h-4"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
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
                                                    onClick={() => {
                                                        setShowAccountMenu(false);
                                                        setShowSignOutModal(true);
                                                    }}
                                                    disabled={signOutMutation.isPending}
                                                    className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-1 cursor-pointer"
                                                >
                                                    <svg
                                                        className="w-4 h-4"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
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
                    </div>
                </div>
            </header>

            <SignOutConfirmationModal
                isOpen={showSignOutModal}
                onClose={() => setShowSignOutModal(false)}
                onConfirm={handleSignOut}
                isLoading={signOutMutation.isPending}
            />
        </>
    );
}
