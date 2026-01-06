/**
 * Account Dashboard
 * Overview of customer account with navigation and quick actions
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-provider";
import { ProtectedRoute } from "@/components/protected-route";
import { createBrowserClient } from "@glanz/supabase-client";

function AccountDashboardContent() {
    const { user } = useAuth();
    const [stats, setStats] = React.useState({
        ordersCount: 0,
        addressesCount: 0,
        hasDefaultAddress: false,
    });
    const [isLoading, setIsLoading] = React.useState(false);

    React.useEffect(() => {
        if (user) {
            setIsLoading(true);
            fetchStats();
        } else {
            setIsLoading(false);
        }
    }, [user]);

    const fetchStats = async () => {
        try {
            const supabase = createBrowserClient();

            // Fetch orders count
            const { count: ordersCount } = await supabase
                .from("orders")
                .select("*", { count: "exact", head: true })
                .eq("customer_id", user!.id);

            // Fetch addresses count and default address
            const { data: addresses, count: addressesCount } = await supabase
                .from("addresses")
                .select("*", { count: "exact" })
                .eq("user_id", user!.id)
                .eq("is_active", true);

            const hasDefaultAddress = addresses?.some((addr) => addr.is_default) || false;

            setStats({
                ordersCount: ordersCount || 0,
                addressesCount: addressesCount || 0,
                hasDefaultAddress,
            });
        } catch (error) {
            console.error("Error fetching stats:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const profileCompletion = React.useMemo(() => {
        let score = 0;
        if (user?.fullName) score += 25;
        if (user?.phone) score += 25;
        if (user?.isEmailVerified) score += 25;
        if (stats.hasDefaultAddress) score += 25;
        return score;
    }, [user, stats.hasDefaultAddress]);

    return (
        <div className="min-h-screen bg-[var(--background)] py-8">
            <div className="container mx-auto px-4 max-w-7xl">
                <h1 className="text-3xl font-bold text-[var(--foreground)] mb-8">My Account</h1>

                {isLoading && (
                    <div className="mb-8 flex items-center gap-2 text-sm text-gray-600">
                        <div className="w-4 h-4 border-2 border-gray-300 border-t-[var(--primary)] rounded-full animate-spin"></div>
                        <span>Loading account information...</span>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* Profile Completion Card */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h3 className="text-sm font-medium text-gray-500 mb-2">Profile Completion</h3>
                        <div className="flex items-center gap-4">
                            <div className="flex-1">
                                <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                                    <div
                                        className="bg-[var(--primary)] h-2 rounded-full transition-all"
                                        style={{ width: `${profileCompletion}%` }}
                                    ></div>
                                </div>
                                <p className="text-2xl font-bold text-[var(--foreground)]">{profileCompletion}%</p>
                            </div>
                        </div>
                        {profileCompletion < 100 && (
                            <Link
                                href="/account/profile"
                                className="mt-4 inline-block text-sm text-[var(--primary)] hover:underline"
                            >
                                Complete profile →
                            </Link>
                        )}
                    </div>

                    {/* Email Verification Card */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h3 className="text-sm font-medium text-gray-500 mb-2">Email Verification</h3>
                        <div className="flex items-center gap-2 mb-2">
                            {user?.isEmailVerified ? (
                                <>
                                    <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                            fillRule="evenodd"
                                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                    <p className="text-lg font-semibold text-green-600">Verified</p>
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                            fillRule="evenodd"
                                            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                    <p className="text-lg font-semibold text-yellow-600">Not Verified</p>
                                </>
                            )}
                        </div>
                        {!user?.isEmailVerified && (
                            <Link
                                href="/account/security"
                                className="text-sm text-[var(--primary)] hover:underline"
                            >
                                Verify email →
                            </Link>
                        )}
                    </div>

                    {/* Default Address Card */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h3 className="text-sm font-medium text-gray-500 mb-2">Default Address</h3>
                        <div className="flex items-center gap-2 mb-2">
                            {stats.hasDefaultAddress ? (
                                <>
                                    <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                            fillRule="evenodd"
                                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                    <p className="text-lg font-semibold text-green-600">Set</p>
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                            fillRule="evenodd"
                                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                    <p className="text-lg font-semibold text-yellow-600">Not Set</p>
                                </>
                            )}
                        </div>
                        <Link
                            href="/account/addresses"
                            className="text-sm text-[var(--primary)] hover:underline"
                        >
                            Manage addresses →
                        </Link>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                    <h2 className="text-xl font-semibold text-[var(--foreground)] mb-4">Quick Actions</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Link
                            href="/account/profile"
                            className="p-4 border border-gray-200 rounded-lg hover:border-[var(--primary)] hover:bg-[var(--primary)]/5 transition-colors"
                        >
                            <h3 className="font-medium text-[var(--foreground)] mb-1">Edit Profile</h3>
                            <p className="text-sm text-gray-600">Update your personal information</p>
                        </Link>
                        <Link
                            href="/account/addresses"
                            className="p-4 border border-gray-200 rounded-lg hover:border-[var(--primary)] hover:bg-[var(--primary)]/5 transition-colors"
                        >
                            <h3 className="font-medium text-[var(--foreground)] mb-1">Manage Addresses</h3>
                            <p className="text-sm text-gray-600">Add or edit your addresses</p>
                        </Link>
                        <Link
                            href="/account/orders"
                            className="p-4 border border-gray-200 rounded-lg hover:border-[var(--primary)] hover:bg-[var(--primary)]/5 transition-colors"
                        >
                            <h3 className="font-medium text-[var(--foreground)] mb-1">View Orders</h3>
                            <p className="text-sm text-gray-600">
                                {stats.ordersCount > 0 ? `You have ${stats.ordersCount} order(s)` : "No orders yet"}
                            </p>
                        </Link>
                    </div>
                </div>

                {/* Navigation */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <h2 className="text-xl font-semibold text-[var(--foreground)] mb-4">Account Settings</h2>
                    <nav className="space-y-2">
                        <Link
                            href="/account/profile"
                            className="block py-2 px-4 rounded-lg hover:bg-gray-50 text-gray-700 hover:text-[var(--primary)] transition-colors"
                        >
                            Profile
                        </Link>
                        <Link
                            href="/account/settings"
                            className="block py-2 px-4 rounded-lg hover:bg-gray-50 text-gray-700 hover:text-[var(--primary)] transition-colors"
                        >
                            Settings
                        </Link>
                        <Link
                            href="/account/security"
                            className="block py-2 px-4 rounded-lg hover:bg-gray-50 text-gray-700 hover:text-[var(--primary)] transition-colors"
                        >
                            Security
                        </Link>
                        <Link
                            href="/account/addresses"
                            className="block py-2 px-4 rounded-lg hover:bg-gray-50 text-gray-700 hover:text-[var(--primary)] transition-colors"
                        >
                            Addresses
                        </Link>
                    </nav>
                </div>
            </div>
        </div>
    );
}

export default function AccountPage() {
    return (
        <ProtectedRoute>
            <AccountDashboardContent />
        </ProtectedRoute>
    );
}

