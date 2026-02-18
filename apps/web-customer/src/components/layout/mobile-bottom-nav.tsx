"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { Home, Grid, ShoppingCart, Heart, User } from "lucide-react";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";

export function MobileBottomNav() {
    const pathname = usePathname();
    const { user } = useAuth();
    const cartItemCount = useCartStore((state) => state.items.length);
    const wishlistItemCount = useWishlistStore((state) => state.items.length);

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
            label: "Wishlist",
            href: "/wishlist",
            icon: Heart,
            badge: wishlistItemCount > 0 ? (wishlistItemCount > 9 ? "9+" : wishlistItemCount) : null,
        },
        {
            label: "Cart",
            href: "/cart",
            icon: ShoppingCart,
            badge: cartItemCount > 0 ? (cartItemCount > 9 ? "9+" : cartItemCount) : null,
        },
        {
            label: "Account",
            href: user ? "/account" : "/login?redirect=/account",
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
                        (item.href === "/cart" && pathname?.startsWith("/cart")) ||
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
                                <Icon 
                                    size={20} 
                                    className={`${isActive ? "fill-primary/10 stroke-[2.5px]" : "stroke-[2px]"}`}
                                />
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
