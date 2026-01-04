"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth-provider";

export function Header() {
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { user, signOut, isLoading } = useAuth();

    return (
        <>
            {/* Announcement Bar */}
            <div className="bg-[var(--primary)] text-white text-xs font-bold tracking-widest uppercase text-center py-2 relative overflow-hidden">
                <div className="relative z-10">Free Shipping on Orders Over ₹1999 </div>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent w-1/2 h-full -skew-x-12 animate-[shimmer_3s_infinite] translate-x-[-150%]"></div>
            </div>

            <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-gray-100 transition-all duration-300 shadow-sm">
                <div className="container mx-auto px-6 h-20 flex items-center justify-between">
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
                        <span className="font-bold text-xl md:text-2xl tracking-tighter text-[var(--secondary)] transition-colors whitespace-nowrap">
                            G<span className="text-[var(--primary)]">lanz</span>
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    {/* <nav className="hidden md:flex items-center gap-10 text-sm font-semibold tracking-wide uppercase">
                        <Link
                            href="/categories"
                            className="relative text-gray-600 hover:text-[var(--primary)] transition-colors py-2 group"
                        >
                            Categories
                            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[var(--primary)] transition-all group-hover:w-full"></span>
                        </Link>
                        <Link
                            href="/categories"
                            className="relative text-gray-600 hover:text-[var(--primary)] transition-colors py-2 group"
                        >
                            Orders
                            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[var(--primary)] transition-all group-hover:w-full"></span>
                        </Link>
                    </nav> */}

                    {/* Desktop Right Actions */}
                    <div className="hidden md:flex items-center gap-3">
                        {/* Search Toggle */}
                        <button
                            onClick={() => setIsSearchOpen(!isSearchOpen)}
                            className="p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200"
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
                            className="p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200 relative group"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                                />
                            </svg>
                            <span className="absolute top-1 right-1 w-4 h-4 flex items-center justify-center bg-[var(--secondary)] text-white text-[10px] font-bold rounded-full ring-2 ring-white group-hover:scale-110 transition-transform">
                                2
                            </span>
                        </Link>

                        {/* Cart */}
                        <Link
                            href="/cart"
                            className="p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200 relative group"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                />
                            </svg>
                            <span className="absolute top-1 right-1 w-4 h-4 flex items-center justify-center bg-[var(--secondary)] text-white text-[10px] font-bold rounded-full ring-2 ring-white group-hover:scale-110 transition-transform">
                                3
                            </span>
                        </Link>

                        {/* Account / Auth Buttons */}
                        {isLoading ? (
                            <div className="w-8 h-8 border-2 border-gray-300 border-t-[var(--primary)] rounded-full animate-spin"></div>
                        ) : (
                            <>
                                {user ? (
                                    <div className="flex items-center gap-2">
                                        <Link
                                            href="/account"
                                            className="p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200 relative group"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={1.5}
                                                    d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                                                />
                                            </svg>
                                            <span className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full"></span>
                                        </Link>
                                        <div className="relative group">
                                            <button className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg">
                                                <span>{user.fullName || user.email?.split("@")[0]}</span>
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </button>
                                            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                                                <Link
                                                    href="/account"
                                                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-t-lg"
                                                >
                                                    My Account
                                                </Link>
                                                <button
                                                    onClick={signOut}
                                                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-b-lg"
                                                >
                                                    Sign Out
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <Link
                                            href="/auth/signin"
                                            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-[var(--primary)] transition-colors"
                                        >
                                            Sign In
                                        </Link>
                                        <Link
                                            href="/auth/signup"
                                            className="px-4 py-2 text-sm font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] rounded-lg transition-colors"
                                        >
                                            Sign Up
                                        </Link>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="md:hidden p-2 text-gray-500 hover:text-[var(--primary)]"
                        aria-label="Menu"
                    >
                        {isMobileMenuOpen ? (
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        ) : (
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        )}
                    </button>
                </div>

                {/* Mobile Menu */}
                {isMobileMenuOpen && (
                    <div className="md:hidden border-t border-gray-200 bg-white">
                        <div className="container mx-auto px-6 py-4 space-y-3">
                            {isLoading ? (
                                <div className="flex justify-center py-4">
                                    <div className="w-6 h-6 border-2 border-gray-300 border-t-[var(--primary)] rounded-full animate-spin"></div>
                                </div>
                            ) : (
                                <>
                                    {user ? (
                                        <>
                                            <Link
                                                href="/account"
                                                onClick={() => setIsMobileMenuOpen(false)}
                                                className="flex items-center gap-3 py-2 text-gray-700 hover:text-[var(--primary)]"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={1.5}
                                                        d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                                                    />
                                                </svg>
                                                My Account
                                            </Link>
                                            <button
                                                onClick={() => {
                                                    signOut();
                                                    setIsMobileMenuOpen(false);
                                                }}
                                                className="flex items-center gap-3 w-full text-left py-2 text-red-600"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                                                    />
                                                </svg>
                                                Sign Out
                                            </button>
                                        </>
                            ) : (
                                <>
                                    <Link
                                        href="/auth/signin"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="block py-2 text-gray-700 hover:text-[var(--primary)]"
                                    >
                                        Sign In
                                    </Link>
                                    <Link
                                        href="/auth/signup"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="block py-2 px-4 text-center text-white bg-[var(--primary)] rounded-lg"
                                    >
                                        Sign Up
                                    </Link>
                                </>
                            )}
                                </>
                            )}
                            <Link
                                href="/wishlist"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="flex items-center gap-3 py-2 text-gray-700 hover:text-[var(--primary)]"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={1.5}
                                        d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                                    />
                                </svg>
                                Wishlist
                            </Link>
                            <Link
                                href="/cart"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="flex items-center gap-3 py-2 text-gray-700 hover:text-[var(--primary)]"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={1.5}
                                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                    />
                                </svg>
                                Cart
                            </Link>
                        </div>
                    </div>
                )}

                {/* Search Bar (Expandable) */}
                <div
                    className={`
                absolute top-full left-0 w-full bg-white/95 backdrop-blur-md border-b transform transition-all duration-300 origin-top
                ${isSearchOpen ? "opacity-100 scale-y-100" : "opacity-0 scale-y-0 pointer-events-none"}
            `}
                >
                    <div className="container mx-auto max-w-3xl py-6 px-4">
                        <div className="relative group">
                            <input
                                type="text"
                                placeholder="Search for products..."
                                className="w-full pl-12 pr-4 py-4 bg-gray-50 border-transparent rounded-2xl text-lg focus:bg-white focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all placeholder:text-gray-400"
                                autoFocus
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
                        </div>
                    </div>
                </div>
            </header>
        </>
    );
}
