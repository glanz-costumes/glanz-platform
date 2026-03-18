"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { useEffect, useRef, useState } from "react";

interface HeaderUserActionsProps {
    showAccountMenu: boolean;
    setShowAccountMenu: (show: boolean) => void;
    setShowSignOutModal: (show: boolean) => void;
    signOutIsPending: boolean;
    accountMenuRef: React.RefObject<HTMLDivElement | null>;
}

export function HeaderUserActions({
    showAccountMenu,
    setShowAccountMenu,
    setShowSignOutModal,
    signOutIsPending,
    accountMenuRef,
}: HeaderUserActionsProps) {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    
    // Debug log to trace auth state
    if (typeof window !== "undefined") {
        // console.log(`[HeaderUserActions] user: ${user?.id || "NONE"}, loading: ${authLoading}`);
    }

    const cartItemCount = useCartStore((state) => state.items.length);
    const wishlistItemCount = useWishlistStore((state) => state.items.length);
    const [hintVisible, setHintVisible] = useState(false);
    const [hintClosing, setHintClosing] = useState(false);
    const [hintMessage, setHintMessage] = useState("Daily Lucky Spin is available now.");
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const handleHint = (event: Event) => {
            const custom = event as CustomEvent<{ message?: string }>;
            const message = custom?.detail?.message || "Daily Lucky Spin is available now.";

            setHintMessage(message);
            setHintClosing(false);
            setHintVisible(true);

            if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
            }

            closeTimerRef.current = setTimeout(() => {
                setHintClosing(true);
                setTimeout(() => setHintVisible(false), 280);
            }, 3800);
        };

        window.addEventListener("spin-entry-hint", handleHint);
        return () => {
            window.removeEventListener("spin-entry-hint", handleHint);
            if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
            }
        };
    }, []);

    return (
        <div className="flex items-center gap-2 lg:gap-3 shrink-0">
            {/* Wishlist */}
            <Link
                href="/wishlist"
                className="p-2.5 text-gray-600 hover:text-primary rounded-full transition-all duration-200 relative group"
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
                className="p-2.5 text-gray-600 hover:text-primary rounded-full transition-all duration-200 relative group"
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
                {user && hintVisible && (
                    <div
                        className={`absolute right-0 top-full mt-3 w-72 max-w-[80vw] bg-sky-50 border border-sky-200 rounded-2xl shadow-2xl z-50 px-4 py-3 origin-top-right transition-all duration-300 ${
                            hintClosing
                                ? "opacity-0 scale-90 -translate-y-2"
                                : "opacity-100 scale-100 translate-y-0"
                        }`}
                    >
                        <div className="absolute -top-2 right-7 w-4 h-4 bg-sky-50 border-l border-t border-sky-200 rotate-45" />
                        <p className="text-sm font-bold text-sky-900">🎉 Lucky Spin ✨</p>
                        <p className="mt-1 text-sm text-sky-800">🎁 {hintMessage}</p>
                        <Link
                            href="/account/spin"
                            onClick={() => {
                                setHintClosing(true);
                                setTimeout(() => setHintVisible(false), 280);
                                setShowAccountMenu(false);
                            }}
                            className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sky-900 text-white text-sm font-bold hover:bg-sky-800 transition-all"
                        >
                            🌀 Try now
                        </Link>
                    </div>
                )}

                <button
                    onClick={() => {
                        if (!authLoading && !user) {
                            router.push("/login");
                        } else {
                            setShowAccountMenu(!showAccountMenu);
                        }
                    }}
                    className={`transition-all duration-200 cursor-pointer flex items-center justify-center ${
                        user 
                            ? "w-10 h-10 rounded-full bg-primary/10 text-primary hover:bg-primary/20" 
                            : "p-2.5 text-gray-600 hover:text-primary rounded-full hover:bg-gray-50"
                    }`}
                    aria-label="Account Menu"
                    aria-expanded={showAccountMenu}
                    aria-haspopup="true"
                    suppressHydrationWarning
                >
                    {user ? (
                        <span className="text-sm font-bold uppercase">
                            {user.fullName ? user.fullName.charAt(0) : user.email.charAt(0)}
                        </span>
                    ) : (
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
                    )}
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
                                className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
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
                                href="/account/spin"
                                onClick={() => setShowAccountMenu(false)}
                                className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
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
                                        d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5a2 2 0 10-2 2h2zm0 0l4 4m-4-4l-4 4m4-4l4-4m-4 4l-4-4"
                                    />
                                </svg>
                                Lucky Spin
                            </Link>
                            <Link
                                href="/account/rewards"
                                onClick={() => setShowAccountMenu(false)}
                                className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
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
                                        d="M20 12v10H4V12m16 0h2a2 2 0 002-2V7a2 2 0 00-2-2h-3.17M4 12H2a2 2 0 01-2-2V7a2 2 0 012-2h3.17m0 0a3 3 0 106 0m-6 0h6"
                                    />
                                </svg>
                                My Rewards
                            </Link>
                            <Link
                                href="/orders"
                                onClick={() => setShowAccountMenu(false)}
                                className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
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
                                disabled={signOutIsPending}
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
                                {signOutIsPending ? "Signing out..." : "Sign Out"}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
