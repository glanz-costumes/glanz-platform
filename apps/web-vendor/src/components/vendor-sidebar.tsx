/**
 * Vendor Sidebar Component
 * Responsive with mobile toggle
 */

"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { createBrowserClient } from "@glanz/supabase-client";
import { usePrefetchOrders } from "@/lib/hooks/use-orders-query";
import { usePrefetchProducts } from "@/lib/hooks/use-products-query";
import { useVendorStore } from "@/stores/use-vendor-store";

// Sub-navigation items for Analytics
const analyticsSubItems = [
    {
        name: "Overview",
        href: "/dashboard/analytics",
    },
    {
        name: "Customer Insights",
        href: "/dashboard/analytics/customers",
    },
];

// Navigation items for vendor portal (based on README features)
const navItems = [
    {
        section: "Overview",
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
        section: "Commerce",
        name: "My Store",
        href: "/dashboard/store",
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
        section: "Commerce",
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
        section: "Commerce",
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
        section: "Insights",
        name: "Analytics",
        href: "/dashboard/analytics",
        hasSubItems: true,
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
            </svg>
        ),
    },
    {
        section: "Settings",
        name: "Team Members",
        href: "/dashboard/members",
        ownerOnly: true,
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
];

interface VendorSidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

export function VendorSidebar({ isOpen = true, onClose }: VendorSidebarProps) {
    const pathname = usePathname();
    const { signOut, user } = useAuth();
    const { vendor, fetchVendorProfile } = useVendorStore();
    const [isLoggingOut, setIsLoggingOut] = React.useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false);
    const [vendorRole, setVendorRole] = React.useState<string | null>(null);
    
    // Prefetch hooks for sidebar hover
    const prefetchOrders = usePrefetchOrders();
    const prefetchProducts = usePrefetchProducts();

    // Load vendor profile so we can show owner name in sidebar
    React.useEffect(() => {
        if (user?.id) fetchVendorProfile();
    }, [user?.id, fetchVendorProfile]);

    // Fetch user's vendor role
    React.useEffect(() => {
        async function fetchVendorRole() {
            if (!user?.id) return;

            const supabase = createBrowserClient();
            const { data: membership } = await supabase
                .from("vendor_members")
                .select("role")
                .eq("user_id", user.id)
                .single();

            if (membership) {
                setVendorRole(membership.role);
            }
        }

        fetchVendorRole();
    }, [user?.id]);

    // Filter nav items based on role
    const filteredNavItems = navItems.filter((item) => !item.ownerOnly || vendorRole === "owner");
    const groupedNavItems = filteredNavItems.reduce((acc, item) => {
        const section = item.section;
        if (!acc[section]) {
            acc[section] = [];
        }
        acc[section].push(item);
        return acc;
    }, {} as Record<string, typeof filteredNavItems>);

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

    return (
        <>
            {/* Logout Confirmation Dialog */}
            <ConfirmDialog
                open={showLogoutConfirm}
                title="Logout?"
                message="Are you sure you want to logout from the vendor portal?"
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
                        <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 bg-white p-0.5">
                            <Image
                                src="https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png"
                                alt="Glanz Logo"
                                width={40}
                                height={40}
                                className="object-contain w-full h-full"
                                unoptimized
                            />
                        </div>
                        <div>
                            <h2 className="font-semibold text-sm text-white">Glanz Vendor</h2>
                            <p className="text-xs" style={{ color: "rgba(255,255,255,0.7)" }}>
                                {vendor?.owner_name || user?.fullName || "Store Management"}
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
                <nav className="flex-1 p-4 space-y-4 overflow-y-auto">
                    {Object.entries(groupedNavItems).map(([section, items]) => (
                        <div key={section} className="space-y-1">
                            <p className="px-3 pb-1 text-[10px] uppercase tracking-[0.12em] font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
                                {section}
                            </p>
                            {items.map((item) => {
                                const isActive =
                                    pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href));
                                const isAnalyticsSection = item.hasSubItems && pathname?.startsWith("/dashboard/analytics");

                                return (
                                    <div key={item.name}>
                                        <Link
                                            href={item.href}
                                            prefetch={true}
                                            onClick={handleNavClick}
                                            className="relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all"
                                            style={{
                                                background: isActive ? "var(--admin-secondary)" : "transparent",
                                                color: isActive ? "#fff" : "rgba(255,255,255,0.86)",
                                            }}
                                            onMouseEnter={(e) => {
                                                if (!isActive) {
                                                    e.currentTarget.style.background = "rgba(255,255,255,0.08)";
                                                }
                                                if (item.href === "/dashboard/orders") {
                                                    prefetchOrders({ page: 1, limit: 20 });
                                                } else if (item.href === "/dashboard/products") {
                                                    prefetchProducts({ page: 1, limit: 12 });
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                if (!isActive) {
                                                    e.currentTarget.style.background = "transparent";
                                                }
                                            }}
                                        >
                                            {isActive && (
                                                <span
                                                    className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r"
                                                    style={{ background: "rgba(255,255,255,0.95)" }}
                                                    aria-hidden
                                                />
                                            )}
                                            {item.icon}
                                            <span className="font-medium">{item.name}</span>
                                            {item.hasSubItems && (
                                                <svg
                                                    className={`w-4 h-4 ml-auto transition-transform ${isAnalyticsSection ? "rotate-180" : ""}`}
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M19 9l-7 7-7-7"
                                                    />
                                                </svg>
                                            )}
                                        </Link>
                                        {item.hasSubItems && isAnalyticsSection && (
                                            <div className="ml-8 mt-1 space-y-1">
                                                {analyticsSubItems.map((subItem) => {
                                                    const isSubActive = pathname === subItem.href;
                                                    return (
                                                        <Link
                                                            key={subItem.name}
                                                            href={subItem.href}
                                                            prefetch={true}
                                                            onClick={handleNavClick}
                                                            className="block px-3 py-2 rounded-lg text-sm transition-all"
                                                            style={{
                                                                background: isSubActive ? "rgba(255,255,255,0.12)" : "transparent",
                                                                color: isSubActive ? "#fff" : "rgba(255,255,255,0.75)",
                                                            }}
                                                            onMouseEnter={(e) => {
                                                                if (!isSubActive) {
                                                                    e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                                                                }
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                if (!isSubActive) {
                                                                    e.currentTarget.style.background = "transparent";
                                                                }
                                                            }}
                                                        >
                                                            {subItem.name}
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                {/* Logout Button */}
                <div className="p-4 border-t" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
                    <button
                        onClick={handleLogoutClick}
                        disabled={isLoggingOut}
                        className="flex items-center gap-3 cursor-pointer w-full px-3 py-2.5 rounded-lg transition-all"
                        style={{ color: "rgba(255,255,255,0.8)" }}
                        onMouseEnter={(e) => {
                            if (!isLoggingOut) {
                                e.currentTarget.style.background = "rgba(255,255,255,0.08)";
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (!isLoggingOut) {
                                e.currentTarget.style.background = "transparent";
                            }
                        }}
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
            className="lg:hidden fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-4 z-30 border-b"
            style={{ 
                background: "var(--admin-bg-sidebar)",
                borderColor: "rgba(255,255,255,0.1)"
            }}
        >
            <button onClick={onMenuClick} className="p-2 rounded transition-colors hover:bg-white/10" style={{ color: "rgba(255,255,255,0.9)" }}>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 bg-white p-0.5">
                    <Image
                        src="https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png"
                        alt="Glanz Logo"
                        width={32}
                        height={32}
                        className="object-contain w-full h-full"
                    />
                </div>
                <span className="font-semibold text-sm text-white">Glanz Vendor</span>
            </div>
            <div className="w-10" /> {/* Spacer for centering */}
        </header>
    );
}
