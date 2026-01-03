"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export function Header() {
    const [isSearchOpen, setIsSearchOpen] = useState(false);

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
                    <Link href="/" className="flex items-center gap-3 group">
                        <Image src="/image.svg" alt="Logo" width={50} height={50} className="bg-transparent" />
                        <span className="font-bold text-2xl tracking-tighter text-[var(--secondary)] transition-colors">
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

                    {/* Right Actions */}
                    <div className="flex items-center gap-2">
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

                         {/* Account */}
                        <Link
                            href="/account"
                            className="hidden sm:block p-3 text-gray-500 hover:bg-gray-50 hover:text-[var(--primary)] rounded-full transition-all duration-200"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                                />
                            </svg>
                        </Link>
                    </div>
                </div>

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
