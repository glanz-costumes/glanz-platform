/**
 * Admin Sidebar Component
 * Responsive with mobile toggle
 */

"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";

// Navigation items
interface NavItem {
    name: string;
    href: string;
    icon: React.ReactNode;
    children?: NavItem[];
}

const navItems: NavItem[] = [
    {
        name: "Dashboard",
        href: "/dashboard",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                />
            </svg>
        ),
    },
    {
        name: "Vendors",
        href: "/dashboard/vendors",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
            </svg>
        ),
    },
    {
        name: "Categories",
        href: "/dashboard/categories",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
            </svg>
        ),
    },
    {
        name: "Banners",
        href: "/dashboard/banners",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
            </svg>
        ),
    },
    {
        name: "Products",
        href: "/dashboard/products",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
            </svg>
        ),
    },
    {
        name: "Promotions",
        href: "/dashboard/promotions",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
                />
            </svg>
        ),
    },
    {
        name: "Coupons",
        href: "/dashboard/coupons",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
                />
            </svg>
        ),
    },
    {
        name: "Spin Wheel",
        href: "/dashboard/spin-wheel",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5a2 2 0 10-2 2h2zm0 0l4 4m-4-4l-4 4m4-4l4-4m-4 4l-4-4"
                />
            </svg>
        ),
    },
    {
        name: "Customers",
        href: "/dashboard/customers",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
            </svg>
        ),
    },
    {
        name: "Orders",
        href: "/dashboard/orders",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                />
            </svg>
        ),
    },
    {
        name: "Settlements",
        href: "/dashboard/settlements",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
            </svg>
        ),
    },
    {
        name: "Settings",
        href: "/dashboard/settings",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
        ),
    },
    {
        name: "Reviews",
        href: "/dashboard/reviews",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.921-.755 1.688-1.54 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
            </svg>
        ),
    },
];

interface AdminSidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

export function AdminSidebar({ isOpen = true, onClose }: AdminSidebarProps) {
    const pathname = usePathname();
    const { signOut, user } = useAuth();
    const [isLoggingOut, setIsLoggingOut] = React.useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false);
    const [expandedItems, setExpandedItems] = React.useState<Set<string>>(new Set());

    const handleLogoutClick = () => {
        setShowLogoutConfirm(true);
    };

    const handleLogoutConfirm = async () => {
        setShowLogoutConfirm(false);
        setIsLoggingOut(true);
        await signOut();
    };

    const handleNavClick = () => {
        if (onClose) onClose();
    };

    const toggleExpanded = (itemName: string) => {
        setExpandedItems((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(itemName)) {
                newSet.delete(itemName);
            } else {
                newSet.add(itemName);
            }
            return newSet;
        });
    };

    const isItemActive = (item: NavItem): boolean => {
        if (pathname === item.href) return true;
        if (item.href !== "/dashboard" && pathname?.startsWith(item.href)) {
            // Check if any child is active
            if (item.children) {
                return item.children.some((child) => pathname?.startsWith(child.href));
            }
            return true;
        }
        return false;
    };

    const isChildActive = (child: NavItem): boolean => {
        return pathname === child.href || pathname?.startsWith(child.href);
    };

    return (
        <>
            {/* Logout Confirmation Dialog */}
            <ConfirmDialog
                open={showLogoutConfirm}
                title="Logout?"
                message="Are you sure you want to logout from the admin panel?"
                confirmText="Logout"
                cancelText="Cancel"
                variant="warning"
                onConfirm={handleLogoutConfirm}
                onCancel={() => setShowLogoutConfirm(false)}
            />

            {/* Mobile Overlay */}
            {isOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />}

            {/* Sidebar */}
            <aside
                className={`
          fixed left-0 top-0 h-screen flex flex-col z-50
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
                style={{
                    width: "var(--admin-sidebar-width)",
                    background: "var(--admin-bg-sidebar)",
                }}
            >
                {/* Logo */}
                <div
                    className="p-5 border-b flex items-center justify-between"
                    style={{ borderColor: "rgba(255,255,255,0.1)" }}
                >
                    <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 flex-shrink-0 rounded-full overflow-hidden bg-white p-0.5">
                            <Image
                                src="https://api.glanzcostumes.com/storage/v1/object/public/logo/glanzlogo.png"
                                alt="Glanz Logo"
                                fill
                                className="object-contain"
                                sizes="40px"
                            />
                        </div>
                        <div>
                            <h2 className="font-semibold text-white">Glanz Admin</h2>
                            <p className="text-xs" style={{ color: "var(--admin-text-light)" }}>
                                {user?.fullName || "Platform Control"}
                            </p>
                        </div>
                    </div>
                    {/* Mobile Close Button */}
                    <button
                        onClick={onClose}
                        className="lg:hidden p-1 rounded"
                        style={{ color: "var(--admin-text-light)" }}
                    >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => {
                        const isActive =
                            pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href));

                        // If item has children, render with expandable structure
                        if (item.children && item.children.length > 0) {
                            const isExpanded =
                                expandedItems.has(item.name) ||
                                (item.children && item.children.some((child) => isChildActive(child)));

                            return (
                                <div key={item.name}>
                                    <div className="flex items-center">
                                        <Link
                                            href={item.href}
                                            onClick={handleNavClick}
                                            className="flex-1 flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all"
                                            style={{
                                                background: isActive ? "var(--admin-secondary)" : "transparent",
                                                color: isActive ? "#fff" : "var(--admin-text-light)",
                                            }}
                                            onMouseEnter={(e) => {
                                                if (!isActive) {
                                                    e.currentTarget.style.background = "var(--admin-bg-sidebar-hover)";
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                if (!isActive) {
                                                    e.currentTarget.style.background = "transparent";
                                                }
                                            }}
                                        >
                                            {item.icon}
                                            <span className="font-medium">{item.name}</span>
                                        </Link>
                                        <button
                                            onClick={() => toggleExpanded(item.name)}
                                            className="p-1 rounded transition-all"
                                            style={{ color: "var(--admin-text-light)" }}
                                        >
                                            <svg
                                                className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M9 5l7 7-7 7"
                                                />
                                            </svg>
                                        </button>
                                    </div>
                                    {isExpanded && (
                                        <div className="ml-4 mt-1 space-y-1">
                                            {item.children.map((child) => {
                                                const isChildActiveState = isChildActive(child);
                                                return (
                                                    <Link
                                                        key={child.name}
                                                        href={child.href}
                                                        onClick={handleNavClick}
                                                        className="flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-sm"
                                                        style={{
                                                            background: isChildActiveState
                                                                ? "var(--admin-secondary)"
                                                                : "transparent",
                                                            color: isChildActiveState ? "#fff" : "var(--admin-text-light)",
                                                        }}
                                                        onMouseEnter={(e) => {
                                                            if (!isChildActiveState) {
                                                                e.currentTarget.style.background =
                                                                    "var(--admin-bg-sidebar-hover)";
                                                            }
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            if (!isChildActiveState) {
                                                                e.currentTarget.style.background = "transparent";
                                                            }
                                                        }}
                                                    >
                                                        {child.icon}
                                                        <span>{child.name}</span>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        }

                        // Simple item without children
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                onClick={handleNavClick}
                                className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all"
                                style={{
                                    background: isActive ? "var(--admin-secondary)" : "transparent",
                                    color: isActive ? "#fff" : "var(--admin-text-light)",
                                }}
                                onMouseEnter={(e) => {
                                    if (!isActive) {
                                        e.currentTarget.style.background = "var(--admin-bg-sidebar-hover)";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!isActive) {
                                        e.currentTarget.style.background = "transparent";
                                    }
                                }}
                            >
                                {item.icon}
                                <span className="font-medium">{item.name}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* Logout Button */}
                <div className="p-4 border-t" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
                    <button
                        onClick={handleLogoutClick}
                        disabled={isLoggingOut}
                        className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg transition-all hover:bg-white/10"
                        style={{ color: "var(--admin-text-light)" }}
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                            />
                        </svg>
                        <span className="font-medium">{isLoggingOut ? "Logging out..." : "Logout"}</span>
                    </button>
                </div>
            </aside>
        </>
    );
}

// Mobile Header with Menu Toggle
export function MobileHeader({ onMenuClick }: { onMenuClick: () => void }) {
    return (
        <header
            className="lg:hidden fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-4 z-30"
            style={{ background: "var(--admin-bg-sidebar)" }}
        >
            <button onClick={onMenuClick} className="p-2 rounded" style={{ color: "var(--admin-text-light)" }}>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>
            <div className="flex items-center gap-2">
                <div className="relative w-8 h-8 flex-shrink-0 rounded-full overflow-hidden bg-white p-0.5">
                    <Image
                        src="https://api.glanzcostumes.com/storage/v1/object/public/logo/glanzlogo.png"
                        alt="Glanz Logo"
                        fill
                        className="object-contain"
                        sizes="32px"
                    />
                </div>
                <span className="font-semibold text-white">Glanz Admin</span>
            </div>
            <div className="w-10" /> {/* Spacer for centering */}
        </header>
    );
}
