/**
 * Customer Account Layout with Sidebar Navigation
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { toast } from "sonner";
import { User, MapPin, Heart, ShoppingBag, Package, LogOut, ChevronRight } from "lucide-react";
import { SignOutConfirmationModal } from "@/components/sign-out-confirmation-modal";

interface AccountLayoutProps {
    children: React.ReactNode;
}

const menuItems = [
    {
        title: "My Profile",
        href: "/account",
        icon: User,
    },
    {
        title: "My Addresses",
        href: "/account/addresses",
        icon: MapPin,
    },
    {
        title: "My Wishlist",
        href: "/wishlist",
        icon: Heart,
    },
    {
        title: "My Cart",
        href: "/cart",
        icon: ShoppingBag,
    },
    {
        title: "My Orders",
        href: "/orders",
        icon: Package,
    },
];

export default function AccountLayout({ children }: AccountLayoutProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { user, isLoading, isAuthenticated, isInitialized } = useAuth();
    const signOutMutation = useSignOut();
    const [showSignOutModal, setShowSignOutModal] = React.useState(false);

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
                setShowSignOutModal(false);
                router.push("/");
            },
            onError: (error: unknown) => {
                toast.error((error as Error).message || "Failed to sign out");
                setShowSignOutModal(false);
            },
        });
    };

    // Loading state
    if (isLoading) {
        return (
            <div className="bg-gray-50 min-h-screen pb-6 sm:pb-8">
                <div className="bg-white border-b border-gray-200">
                    <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                        <div className="h-8 sm:h-10 bg-gray-200 rounded w-36 sm:w-48 animate-pulse" />
                    </div>
                </div>
                <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
                    <div className="flex gap-4 sm:gap-8">
                        <div className="hidden lg:block w-64 space-y-2">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="h-12 bg-gray-200 rounded-xl animate-pulse" />
                            ))}
                        </div>
                        <div className="flex-1 h-72 sm:h-96 bg-gray-200 rounded-xl animate-pulse" />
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
        <div className="bg-gray-50 sm:min-h-screen min-h-[calc(50vh-5rem)] pb-6 sm:pb-8">
            {/* Header / Title Area */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                    <h1 className="text-xl sm:text-2xl md:text-4xl font-bold text-gray-900">My Account</h1>
                    <p className="text-gray-500 text-xs sm:text-sm md:text-base mt-1">
                        Welcome back, <span className="font-semibold text-gray-700">{user.fullName || user.email}</span>
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
                    {/* Desktop Sidebar */}
                    <aside className="hidden lg:block w-72 shrink-0">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
                            <div className="p-3 space-y-1">
                                {menuItems.map((item) => {
                                    const isActive = pathname === item.href;
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`group flex items-center justify-between px-4 py-3.5 rounded-xl font-medium transition-all duration-200 ${
                                                isActive
                                                    ? "bg-primary text-white shadow-lg shadow-primary/20"
                                                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <Icon
                                                    className={`w-5 h-5 transition-colors ${
                                                        isActive ? "text-white" : "text-gray-400 group-hover:text-primary"
                                                    }`}
                                                />
                                                {item.title}
                                            </div>
                                            {isActive && <ChevronRight className="w-4 h-4 text-white/50" />}
                                        </Link>
                                    );
                                })}
                            </div>

                            <div className="p-3 mt-2 border-t border-gray-100">
                                <button
                                    onClick={() => setShowSignOutModal(true)}
                                    className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl font-medium text-red-600 hover:bg-red-50 hover:text-red-700 transition-all cursor-pointer group"
                                >
                                    <LogOut className="w-5 h-5 text-red-400 group-hover:text-red-500 transition-colors" />
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    </aside>

                    {/* Mobile Navigation - Clean List */}
                    <div className="lg:hidden bg-white rounded-xl border border-gray-200 overflow-hidden divide-y divide-gray-100">
                        {menuItems.map((item) => {
                            const isActive = pathname === item.href;
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center justify-between px-4 py-3.5 transition-colors ${
                                        isActive ? "bg-primary/5 text-primary" : "text-gray-700 active:bg-gray-50"
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <Icon className={`w-5 h-5 ${isActive ? "text-primary" : "text-gray-400"}`} />
                                        <span className="text-sm font-medium">{item.title}</span>
                                    </div>
                                    <ChevronRight className={`w-4 h-4 ${isActive ? "text-primary" : "text-gray-300"}`} />
                                </Link>
                            );
                        })}
                        <button
                            onClick={() => setShowSignOutModal(true)}
                            disabled={signOutMutation.isPending}
                            className="w-full flex items-center justify-between px-4 py-3.5 text-red-600 active:bg-red-50 transition-colors disabled:opacity-50"
                        >
                            <div className="flex items-center gap-3">
                                <LogOut className="w-5 h-5" />
                                <span className="text-sm font-medium">
                                    {signOutMutation.isPending ? "Signing out..." : "Sign Out"}
                                </span>
                            </div>
                            <ChevronRight className="w-4 h-4 text-red-300" />
                        </button>
                    </div>

                    {/* Main Content */}
                    <main className="flex-1 min-w-0">{children}</main>
                </div>
            </div>

            <SignOutConfirmationModal
                isOpen={showSignOutModal}
                onClose={() => setShowSignOutModal(false)}
                onConfirm={handleSignOut}
                isLoading={signOutMutation.isPending}
            />
        </div>
    );
}
