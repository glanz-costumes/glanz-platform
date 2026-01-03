"use client";

import Link from "next/link";
import { useState } from "react";

export function Header() {
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    return (
        <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-gray-100 transition-all duration-300">
            <div className="container mx-auto px-6 h-20 flex items-center justify-between">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-2 group">
                    <div className="w-10 h-10 rounded-lg bg-[var(--primary)] flex items-center justify-center text-white font-bold text-xl shadow-lg group-hover:shadow-[var(--primary)]/30 transition-shadow">
                        G
                    </div>
                    <span className="font-bold text-2xl tracking-tighter text-gray-900">Glanz</span>
                </Link>

                {/* Desktop Navigation */}
                <nav className="hidden md:flex items-center gap-10 text-sm font-semibold tracking-wide uppercase">
                    <Link
                        href="/"
                        className="relative text-gray-600 hover:text-[var(--primary)] transition-colors py-2 group"
                    >
                        Home
                        <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[var(--primary)] transition-all group-hover:w-full"></span>
                    </Link>
                    <Link
                        href="/categories"
                        className="relative text-gray-600 hover:text-[var(--primary)] transition-colors py-2 group"
                    >
                        Categories
                        <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[var(--primary)] transition-all group-hover:w-full"></span>
                    </Link>
                    <Link
                        href="/new-arrivals"
                        className="relative text-gray-600 hover:text-[var(--primary)] transition-colors py-2 group"
                    >
                        New Arrivals
                        <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[var(--primary)] transition-all group-hover:w-full"></span>
                    </Link>
                    <Link
                        href="/sale"
                        className="relative text-[var(--secondary)] hover:text-red-700 transition-colors py-2 group"
                    >
                        Sale
                        <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[var(--secondary)] transition-all group-hover:w-full"></span>
                    </Link>
                </nav>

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
                                d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                            />
                        </svg>
                        <span className="absolute top-2 right-2 w-2 h-2 bg-[var(--secondary)] rounded-full ring-2 ring-white group-hover:scale-110 transition-transform"></span>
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
    );
}
