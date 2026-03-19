"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { Home, Grid, Package, Heart, User } from "lucide-react";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { useEffect, useRef, useState } from "react";

export function MobileBottomNav() {
    const pathname = usePathname();
    const { user } = useAuth();
    const wishlistItemCount = useWishlistStore((state) => state.items.length);
    const [hintVisible, setHintVisible] = useState(false);
    const [hintClosing, setHintClosing] = useState(false);
    const [hintMessage, setHintMessage] = useState("Daily Lucky Spin is available now.");
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const handleHint = (event: Event) => {
            if (!user) return;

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
    }, [user]);

    const navItems = [
        {
            label: "Home",
            href: "/",
            icon: Home,
        },
        {
            label: "Categories",
            href: "/categories",
            icon: Grid,
        },
        {
            label: "Orders",
            href: user ? "/orders" : "/login?redirect=/orders",
            icon: Package,
        },
        {
            label: "Wishlist",
            href: user ? "/wishlist" : "/login?redirect=/wishlist",
            icon: Heart,
            badge: wishlistItemCount > 0 ? (wishlistItemCount > 9 ? "9+" : wishlistItemCount) : null,
        },
        {
            label: "Account",
            href: user ? "/account" : "/login",
            icon: User,
        },
    ];

    // Don't show on certain pages (checkout, auth, product details, etc.)
    const hideOnPages = ["/checkout", "/payment", "/auth/", "/login", "/signup", "/products/"];
    if (hideOnPages.some((page) => pathname?.startsWith(page))) {
        return null;
    }

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-t border-gray-100 lg:hidden safe-area-pb pb-1 shadow-[0_-1px_10px_rgba(0,0,0,0.05)]">
            <div className="flex items-center justify-around h-16">
                {navItems.map((item, index) => {
                    const isActive =
                        pathname === item.href ||
                        (item.href === "/" && pathname === "/") ||
                        (item.href === "/categories" && pathname?.startsWith("/categories")) ||
                        (item.href === "/wishlist" && pathname?.startsWith("/wishlist")) ||
                        (item.href === "/orders" && pathname?.startsWith("/orders")) ||
                        (item.href === "/account" && pathname?.startsWith("/account"));
                    
                    const Icon = item.icon;
                    
                    return (
                        <Link
                            key={`${item.label}-${index}`}
                            href={item.href}
                            className={`flex flex-col items-center justify-center gap-1.5 flex-1 h-full relative transition-all duration-200 active:opacity-70 ${
                                isActive ? "text-primary" : "text-gray-500 hover:text-gray-900"
                            }`}
                            aria-label={item.label}
                            aria-current={isActive ? "page" : undefined}
                        >
                            <div className="relative">
                                {item.label === "Account" && user ? (
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all duration-200 ${
                                        isActive 
                                            ? "bg-primary text-white border-primary shadow-sm" 
                                            : "bg-gray-100 text-gray-600 border-gray-200"
                                    }`}>
                                        <span className="text-[10px] font-bold uppercase leading-none">
                                            {user.fullName ? user.fullName.charAt(0) : user.email.charAt(0)}
                                        </span>
                                    </div>
                                ) : (
                                    <Icon 
                                        size={20} 
                                        className={`${isActive ? "fill-primary/10 stroke-[2.5px]" : "stroke-[2px]"}`}
                                    />
                                )}

                                {item.label === "Account" && user && hintVisible && (
                                    <div
                                        className={`absolute bottom-full mb-3 right-0 w-56 max-w-[70vw] bg-sky-50 border border-sky-200 rounded-2xl shadow-xl px-3 py-2 origin-bottom-right transition-all duration-300 ${
                                            hintClosing
                                                ? "opacity-0 scale-90 translate-y-2"
                                                : "opacity-100 scale-100 translate-y-0"
                                        }`}
                                    >
                                        <div className="absolute -bottom-2 right-5 w-4 h-4 bg-sky-50 border-r border-b border-sky-200 rotate-45" />
                                        <p className="text-[11px] font-bold text-sky-900">🎉 Lucky Spin ✨</p>
                                        <p className="mt-0.5 text-[11px] text-sky-800 leading-tight">🎁 {hintMessage}</p>
                                    </div>
                                )}

                                {item.badge && (
                                    <span className="absolute -top-1.5 -right-2 min-w-[15px] h-3.5 flex items-center justify-center bg-primary text-white text-[8px] font-black rounded-full px-1 border border-white shadow-sm ring-1 ring-primary/10">
                                        {item.badge}
                                    </span>
                                )}
                            </div>
                            <span className={`text-[10px] font-bold tracking-tight ${isActive ? "text-primary" : "text-gray-500"}`}>
                                {item.label}
                            </span>
                            
                            {isActive && (
                                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-b-full shadow-[0_1px_4px_rgba(var(--primary-rgb),0.3)]" />
                            )}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
