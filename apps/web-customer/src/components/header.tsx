"use client";

import { createBrowserClient } from "@glanz/supabase-client";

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
    const [showHeaderAddress, setShowHeaderAddress] = useState(true);
    const lastScrollY = useRef(0);
    const scrollThreshold = 10; // Minimum scroll distance to trigger hide/show
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const [showAddressDrawer, setShowAddressDrawer] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const accountMenuRef = useRef<HTMLDivElement>(null);

    // Address state
    const [addresses, setAddresses] = useState<any[]>([]);
    const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);

    // Handle scroll for header shadow and address bar visibility
    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;
            
            // Header shadow
            setIsScrolled(currentScrollY > 10);
            
            // Address bar visibility (hide on scroll down, show on scroll up)
            // Only trigger if scroll difference is more than threshold to prevent "jiggling"
            const scrollDiff = Math.abs(currentScrollY - lastScrollY.current);
            
            if (currentScrollY > 50) {
                if (scrollDiff > scrollThreshold) {
                    if (currentScrollY > lastScrollY.current) {
                        setShowHeaderAddress(false);
                    } else {
                        setShowHeaderAddress(true);
                    }
                }
            } else {
                setShowHeaderAddress(true);
            }
            
            lastScrollY.current = currentScrollY;
        };
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Load recent searches from localStorage
    useEffect(() => {
        const stored = localStorage.getItem("recent_searches");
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
            localStorage.setItem("recent_searches", JSON.stringify(updated));
            return updated;
        });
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

    const fetchAddresses = useCallback(async () => {
        if (!user) {
            setAddresses([]);
            return;
        }

        try {
            setIsLoadingAddresses(true);
            const supabase = createBrowserClient();
            const { data, error } = await supabase
                .from("addresses")
                .select("*")
                .eq("user_id", user.id)
                .eq("is_active", true)
                .order("is_default", { ascending: false });

            if (error) throw error;
            setAddresses(data || []);
        } catch (err) {
            console.error("Error fetching addresses in header:", err);
        } finally {
            setIsLoadingAddresses(false);
        }
    }, [user]);

    useEffect(() => {
        if (user) {
            fetchWishlist();
            mergeLocalCart();
            fetchAddresses();
        } else {
            setAddresses([]);
        }
    }, [user, fetchWishlist, mergeLocalCart, fetchAddresses]);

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
                saveSearch(searchQuery.trim());
                router.push(`/products?include_out_of_stock=true&search=${encodeURIComponent(searchQuery.trim())}`);
                setSearchQuery("");
            }
        },
        [searchQuery, router],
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
        <>

            {/* Main Header */}
            <header
                className={` bg-background/80 backdrop-blur-lg sticky top-0 z-50 w-full transition-all duration-300 ${
                    isScrolled ? "shadow-md border-b border-gray-200" : "shadow-sm"
                }`}
            >
                {/* Mobile Header - Redesigned Row 1 & 2 */}
                {!isSearchPage && (
                    <div className="lg:hidden">
                        {/* Row 1: Logo, Search Icon, Cart */}
                        <div className="flex items-center justify-between px-4 h-14 border-b border-gray-50">
                            <Link href="/" className="flex items-center gap-2 group shrink-0 flex-nowrap">
                                <div className="relative w-7 h-7 shrink-0">
                                    <Image
                                        src="/logo.png"
                                        alt="Glanz"
                                        fill
                                        className="bg-transparent object-contain"
                                        sizes="28px"
                                        priority
                                    />
                                </div>
                                <span className="font-extrabold font-playfair-custom text-lg tracking-tight text-secondary whitespace-nowrap">
                                    GLANZ
                                </span>
                            </Link>

                            <div className="flex items-center gap-3">
                                <Link 
                                    href="/search"
                                    className="p-2 text-gray-600 hover:text-primary transition-colors"
                                    aria-label="Search"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </Link>
                            </div>
                        </div>

                        {/* Row 2: Address Display (With scroll-to-hide logic) */}
                        <div 
                            className={`px-4 bg-white border-b border-gray-100 flex items-center justify-between transition-[max-height,opacity,padding] duration-500 ease-in-out overflow-hidden ${
                                showHeaderAddress ? "max-h-12 opacity-100 py-2.5" : "max-h-0 opacity-0 py-0 border-none"
                            }`}
                        >
                            <div className="flex items-center gap-2 truncate">
                                <svg className="w-3.5 h-3.5 text-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span className="text-[11px] font-medium text-gray-600 truncate">
                                    {authLoading ? (
                                        "Loading..."
                                    ) : user ? (
                                        addresses.length > 0 ? (
                                            <>
                                                Deliver to <span className="font-bold text-gray-900">{addresses[0].city} {addresses[0].pincode}</span>
                                            </>
                                        ) : (
                                            "Add address for delivery details"
                                        )
                                    ) : (
                                        "Select your address to see delivery timing"
                                    )}
                                </span>
                            </div>
                            <button 
                                onClick={() => setShowAddressDrawer(true)}
                                className="text-[11px] font-bold text-primary uppercase tracking-wider pl-2"
                            >
                                Change
                            </button>
                        </div>
                    </div>
                )}

                {/* Desktop Header - Old Premium Design */}
                <div className="hidden lg:block container mx-auto px-4 lg:px-6">
                    {/* Top Bar - Logo on Left, Search & Actions on Right */}
                    <div className="flex items-center justify-between gap-4 lg:gap-6 py-4">
                        {/* Logo - Left Side */}
                        <Link href="/" className="flex items-center gap-2 lg:gap-3 group shrink-0 flex-nowrap">
                            <div className="relative w-12 h-12 lg:w-14 lg:h-14 shrink-0">
                                <Image
                                    src="/logo.png"
                                    alt="Glanz Costumes"
                                    fill
                                    className="bg-transparent object-contain"
                                    sizes="(max-width: 1024px) 48px, 56px"
                                    priority
                                />
                            </div>
                            <span className="font-semibold font-playfair-custom text-3xl lg:text-4xl tracking-tight text-secondary transition-colors whitespace-nowrap">
                                GLANZ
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
                                            setShowSuggestions(true)
                                        }
                                        placeholder="Search for costumes, accessories..."
                                        className="w-full pl-12 pr-10 py-2.5 border border-gray-200 bg-gray-50/50 rounded-full text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-gray-400"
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
                                {/* Search Suggestions Dropdown - Clean & Professional */}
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

                            {/* Right Actions */}
                            <div className="flex items-center gap-2 lg:gap-3 shrink-0">
                                {/* Shops */}
                                {/* <Link
                                    href="/vendors"
                                    className="flex items-center gap-1.5 px-3 py-2 text-gray-600 hover:text-(--primary) rounded-full transition-all duration-200"
                                    aria-label="Shops"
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
                                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                        />
                                    </svg>
                                    <span className="text-sm font-medium hidden xl:inline">Shops</span>
                                </Link> */}

                                {/* Wishlist */}
                                <Link
                                    href="/wishlist"
                                    className="p-2.5 text-gray-600 hover:text-(--primary) rounded-full transition-all duration-200 relative group"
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
                                        <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center bg-primary text-white text-[10px] font-bold rounded-full ring-2 ring-background">
                                            {wishlistItemCount > 99 ? "99+" : wishlistItemCount}
                                        </span>
                                    )}
                                </Link>

                                {/* Cart */}
                                <Link
                                    href="/cart"
                                    className="p-2.5 text-gray-600 hover:text-(--primary) rounded-full transition-all duration-200 relative group"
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
                                        <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center bg-primary text-white text-[10px] font-bold rounded-full ring-2 ring-background">
                                            {cartItemCount > 99 ? "99+" : cartItemCount}
                                        </span>
                                    )}
                                </Link>

                                {/* Account */}
                                <div ref={accountMenuRef} className="relative">
                                    <button
                                        onClick={() => {
                                            if (!authLoading && !user) {
                                                router.push("/login?redirect=/account");
                                            } else {
                                                setShowAccountMenu(!showAccountMenu);
                                            }
                                        }}
                                        className="p-2.5 text-gray-600 hover:text-(--primary) rounded-full transition-all duration-200 cursor-pointer"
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
                                        <div className="absolute right-0 top-full mt-2 w-56 bg-background rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50">
                                            <div className="p-2">
                                                <div className="px-4 py-3 border-b border-gray-100">
                                                    <p className="text-sm font-semibold text-gray-900 truncate">
                                                        {user.fullName || user.email}
                                                    </p>
                                                    <p className="text-xs text-gray-500 truncate mt-0.5">{user.email}</p>
                                                </div>
                                                <Link
                                                    href="/account"
                                                    onClick={() => setShowAccountMenu(false)}
                                                    className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 transition-colors"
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
                                                    className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 transition-colors"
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

            {/* Mobile Address Drawer */}
            <div 
                className={`fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300 lg:hidden ${
                    showAddressDrawer ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                }`}
                onClick={() => setShowAddressDrawer(false)}
            >
                <div 
                    className={`absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 transition-transform duration-300 ${
                        showAddressDrawer ? "translate-y-0" : "translate-y-full"
                    }`}
                    onClick={e => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-2xl font-bold text-gray-900 font-playfair-custom">Select Address</h3>
                        <button onClick={() => setShowAddressDrawer(false)} className="text-gray-400 p-2 -mr-2">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    
                    <div className="space-y-3 mb-8 max-h-[40vh] overflow-y-auto pr-1">
                        <div className="space-y-3">
                            {authLoading || isLoadingAddresses ? (
                                <div className="py-4 text-center text-sm text-gray-500">Loading addresses...</div>
                            ) : !user ? (
                                <Link 
                                    href="/login"
                                    className="w-full text-left p-4 border border-gray-100 rounded-2xl flex items-start gap-4 hover:border-primary/30 hover:bg-primary/5 transition-all active:scale-[0.98] cursor-pointer group"
                                    onClick={() => setShowAddressDrawer(false)}
                                >
                                    <div className="w-5 h-5 rounded-full border border-gray-300 mt-0.5 shrink-0 group-hover:border-primary/50" />
                                    <div className="flex-1">
                                        <p className="font-bold text-gray-900">Login to see saved addresses</p>
                                        <p className="text-sm text-primary font-bold mt-1">Login Now</p>
                                    </div>
                                </Link>
                            ) : addresses.length > 0 ? (
                                <>
                                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-6 mb-2 ml-1">Saved Addresses</div>
                                    {addresses.map((address) => (
                                        <button 
                                            key={address.id}
                                            className={`w-full text-left p-4 border rounded-2xl flex items-start gap-4 transition-all active:scale-[0.98] cursor-pointer ${
                                                address.is_default ? "border-primary bg-primary/5" : "border-gray-100"
                                            }`}
                                            onClick={() => {
                                                // Handle selection logic later if needed
                                                setShowAddressDrawer(false);
                                            }}
                                        >
                                            <div className={`w-5 h-5 rounded-full border mt-0.5 shrink-0 flex items-center justify-center ${
                                                address.is_default ? "border-primary" : "border-gray-300"
                                            }`}>
                                                {address.is_default && <div className="w-2.5 h-2.5 bg-primary rounded-full" />}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-bold text-gray-900">{address.full_name}</p>
                                                    <span className="px-1.5 py-0.5 bg-gray-100 text-[10px] font-bold text-gray-500 rounded uppercase">{address.type}</span>
                                                </div>
                                                <p className="text-xs text-gray-600 mt-1 line-clamp-1">{address.address_line1}, {address.city}</p>
                                                <p className="text-[10px] text-gray-400 mt-0.5">{address.phone}</p>
                                            </div>
                                        </button>
                                    ))}
                                    <Link 
                                        href="/account/addresses"
                                        className="w-full p-4 border-2 border-dashed border-gray-200 rounded-2xl flex items-center justify-center gap-2 text-gray-500 hover:text-primary hover:border-primary/30 transition-all active:scale-[0.98] cursor-pointer"
                                        onClick={() => setShowAddressDrawer(false)}
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        <span className="text-sm font-bold">Add New Address</span>
                                    </Link>
                                </>
                            ) : (
                                <div className="text-center py-6">
                                    <p className="text-sm text-gray-500 mb-4">No addresses saved yet</p>
                                    <Link 
                                        href="/account/addresses"
                                        className="inline-flex items-center gap-2 px-6 py-2 bg-primary text-white text-sm font-bold rounded-xl"
                                        onClick={() => setShowAddressDrawer(false)}
                                    >
                                        Add your first address
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <button 
                        className="w-full py-4 bg-primary text-white font-bold rounded-2xl shadow-lg shadow-primary/20"
                        onClick={() => setShowAddressDrawer(false)}
                    >
                        Save & Continue
                    </button>
                </div>
            </div>
        </>
    );
}
