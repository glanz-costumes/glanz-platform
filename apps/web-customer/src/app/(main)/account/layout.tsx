/**
 * Customer Account Layout with Sidebar Navigation
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { toast } from "sonner";

interface AccountLayoutProps {
    children: React.ReactNode;
}

const menuItems = [
    {
        title: "My Profile",
        href: "/account",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
            </svg>
        ),
    },
    {
        title: "My Addresses",
        href: "/account/addresses",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
        ),
    },
    {
        title: "My Wishlist",
        href: "/wishlist",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
            </svg>
        ),
    },
    {
        title: "My Cart",
        href: "/cart",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                />
            </svg>
        ),
    },
    {
        title: "My Orders",
        href: "/orders",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                />
            </svg>
        ),
    },
];

export default function AccountLayout({ children }: AccountLayoutProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { user, isLoading, isAuthenticated, isInitialized } = useAuth();
    const signOutMutation = useSignOut();

    // Redirect to login if not authenticated
    React.useEffect(() => {
        if (isInitialized && !isLoading && !isAuthenticated) {
            router.push("/auth/signin?redirect=/account");
        }
    }, [isLoading, isAuthenticated, isInitialized, router]);

    const handleSignOut = () => {
        signOutMutation.mutate(undefined, {
            onSuccess: () => {
                toast.success("Signed out successfully");
                router.push("/");
            },
            onError: (error: any) => {
                toast.error(error.message || "Failed to sign out");
            },
        });
    };

    // Loading state
    if (isLoading) {
        return (
            <div className="bg-gray-50 min-h-screen pb-8">
                <div className="bg-white border-b border-gray-200">
                    <div className="container mx-auto px-6 py-6">
                        <div className="h-10 bg-gray-200 rounded w-48 animate-pulse" />
                    </div>
                </div>
                <div className="container mx-auto px-6 py-6">
                    <div className="flex gap-8">
                        <div className="hidden lg:block w-64 space-y-2">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="h-12 bg-gray-200 rounded-xl animate-pulse" />
                            ))}
                        </div>
                        <div className="flex-1 h-96 bg-gray-200 rounded-xl animate-pulse" />
                    </div>
                </div>
            </div>
        );
    }

    // Not authenticated - show nothing (redirect will happen)
    if (!isAuthenticated || !user) {
        return null; // Return null to prevent flash, redirect will happen
    }

    return (
        <div className="bg-gray-50 min-h-screen pb-8">
            {/* Header / Title Area */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-6 py-6">
                    <h1 className="text-2xl md:text-4xl font-bold text-gray-900">My Account</h1>
                    <p className="text-gray-500 text-sm md:text-base mt-1">
                        Welcome back, <span className="font-semibold text-gray-700">{user.fullName || user.email}</span>
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-6 py-6">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Desktop Sidebar */}
                    <aside className="hidden lg:block w-64 flex-shrink-0">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
                            <nav className="p-2">
                                {menuItems.map((item) => {
                                    const isActive = pathname === item.href;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                                                isActive
                                                    ? "bg-[var(--primary)] text-white"
                                                    : "text-gray-700 hover:bg-gray-50 hover:text-[var(--primary)]"
                                            }`}
                                        >
                                            {item.icon}
                                            {item.title}
                                        </Link>
                                    );
                                })}
                            </nav>
                            <div className="border-t border-gray-100 p-2">
                                <button
                                    onClick={handleSignOut}
                                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                                >
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={1.5}
                                            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                                        />
                                    </svg>
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    </aside>

                    {/* Mobile Navigation */}
                    <div className="lg:hidden">
                        <div className="flex gap-2 overflow-x-auto pb-2 -mx-6 px-6">
                            {menuItems.map((item) => {
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-all ${
                                            isActive
                                                ? "bg-[var(--primary)] text-white"
                                                : "bg-white text-gray-700 border border-gray-200"
                                        }`}
                                    >
                                        {item.icon}
                                        {item.title}
                                    </Link>
                                );
                            })}
                        </div>
                        {/* Mobile Logout Button */}
                        <div className="mt-4 -mx-6 px-6">
                            <button
                                onClick={handleSignOut}
                                disabled={signOutMutation.isPending}
                                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium text-red-600 bg-white border border-red-200 hover:bg-red-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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

                    {/* Main Content */}
                    <main className="flex-1 min-w-0">{children}</main>
                </div>
            </div>
        </div>
    );
}
