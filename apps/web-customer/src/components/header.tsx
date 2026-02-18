"use client";

import { createBrowserClient } from "@glanz/supabase-client";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { toast } from "sonner";
import { SignOutConfirmationModal } from "@/components/sign-out-confirmation-modal";
import { SearchBar } from "./header/SearchBar";
import { HeaderUserActions } from "./header/HeaderUserActions";
import { AddressHeaderSelector } from "./header/AddressHeaderSelector";
import { Address } from "@/types/address";
import { ShoppingCart } from "lucide-react";

export function Header() {
    const router = useRouter();
    const pathname = usePathname();
    const { user, isLoading: authLoading } = useAuth();
    const signOutMutation = useSignOut();
    const cartItemCount = useCartStore((state) => state.items.length);
    
    const isSearchPage = pathname === "/search";
    const [showAccountMenu, setShowAccountMenu] = useState(false);
    const [showSignOutModal, setShowSignOutModal] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [showHeaderAddress, setShowHeaderAddress] = useState(true);
    const lastScrollY = useRef(0);
    const scrollThreshold = 10;
    const [showAddressDrawer, setShowAddressDrawer] = useState(false);
    const accountMenuRef = useRef<HTMLDivElement>(null);

    // Address state
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);

    // Handle scroll for header shadow and address bar visibility
    useEffect(() => {
        let rafId: number | null = null;
        
        const handleScroll = () => {
            if (rafId) return; // Skip if a frame is already queued
            rafId = requestAnimationFrame(() => {
                const currentScrollY = window.scrollY;
                setIsScrolled(currentScrollY > 10);
                
                const scrollDiff = Math.abs(currentScrollY - lastScrollY.current);
                if (currentScrollY > 50) {
                    if (scrollDiff > scrollThreshold) {
                        setShowHeaderAddress(currentScrollY <= lastScrollY.current);
                    }
                } else {
                    setShowHeaderAddress(true);
                }
                lastScrollY.current = currentScrollY;
                rafId = null;
            });
        };
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", handleScroll);
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, []);

    const fetchWishlist = useWishlistStore((state) => state.fetchWishlist);
    const mergeLocalCart = useCartStore((state) => state.mergeLocalWithRemote);

    const fetchAddresses = useCallback(async () => {
        if (!user) {
            setAddresses([]);
            return;
        }

        try {
            setIsLoadingAddresses(true);
            const supabase = createBrowserClient();
            const { data, error } = await supabase
                .from("addresses")
                .select("*")
                .eq("user_id", user.id)
                .eq("is_active", true)
                .order("is_default", { ascending: false });

            if (error) throw error;
            setAddresses(data || []);
        } catch (err) {
            console.error("Error fetching addresses in header:", err);
        } finally {
            setIsLoadingAddresses(false);
        }
    }, [user]);

    useEffect(() => {
        if (user) {
            fetchWishlist();
            mergeLocalCart();
            fetchAddresses();
        } else {
            setAddresses([]);
        }
    }, [user, fetchWishlist, mergeLocalCart, fetchAddresses]);

    // Handle sign out
    const handleSignOut = useCallback(() => {
        signOutMutation.mutate(undefined, {
            onSuccess: () => {
                toast.success("Signed out successfully");
                setShowAccountMenu(false);
                setShowSignOutModal(false);
                router.push("/");
            },
            onError: (error: unknown) => {
                const errorMessage = error instanceof Error ? error.message : "Failed to sign out";
                toast.error(errorMessage);
                setShowSignOutModal(false);
            },
        });
    }, [signOutMutation, router]);

    return (
        <>
            <header
                className={` bg-background sticky top-0 z-50 w-full transition-all duration-300 ${
                    isScrolled ? "shadow-md border-b border-gray-200" : "shadow-sm"
                }`}
            >
                {/* Mobile Header */}
                {!isSearchPage && (
                    <div className="lg:hidden">
                        <div className="flex items-center justify-between gap-3 px-4 h-14 border-b border-gray-50">
                            <Link href="/" className="flex items-center gap-2 group shrink-0 flex-nowrap">
                                <div className="relative w-7 h-7 shrink-0">
                                    <Image
                                        src="/logo.png"
                                        alt="Glanz"
                                        fill
                                        className="bg-transparent object-contain"
                                        sizes="28px"
                                        priority
                                    />
                                </div>
                                <span className="font-extrabold font-playfair-custom text-lg tracking-tight text-secondary whitespace-nowrap">
                                    GLANZ
                                </span>
                            </Link>

                            <div className="flex items-center gap-1">
                                <Link 
                                    href="/search"
                                    className="p-3 text-gray-600 hover:text-primary transition-colors active:bg-gray-100 rounded-full"
                                    aria-label="Open Search"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </Link>

                                <Link 
                                    href="/cart"
                                    className="p-3 text-gray-600 hover:text-primary transition-colors active:bg-gray-100 rounded-full relative"
                                    aria-label="Open Cart"
                                >
                                    <ShoppingCart className="w-5 h-5" />
                                    {cartItemCount > 0 && (
                                        <span className="absolute top-2 right-2 min-w-[16px] h-4 flex items-center justify-center bg-primary text-white text-[9px] font-black rounded-full px-1 border-2 border-white">
                                            {cartItemCount > 9 ? "9+" : cartItemCount}
                                        </span>
                                    )}
                                </Link>
                            </div>
                        </div>

                        <AddressHeaderSelector 
                            showHeaderAddress={showHeaderAddress}
                            addresses={addresses}
                            authLoading={authLoading || isLoadingAddresses}
                            showAddressDrawer={showAddressDrawer}
                            setShowAddressDrawer={setShowAddressDrawer}
                        />
                    </div>
                )}

                {/* Desktop Header */}
                <div className="hidden lg:block container mx-auto px-4 lg:px-6">
                    <div className="flex items-center justify-between gap-4 lg:gap-6 py-4">
                        <Link href="/" className="flex items-center gap-2 lg:gap-3 group shrink-0 flex-nowrap">
                            <div className="relative w-12 h-12 lg:w-14 lg:h-14 shrink-0">
                                <Image
                                    src="/logo.png"
                                    alt="Glanz Costumes"
                                    fill
                                    className="bg-transparent object-contain"
                                    sizes="(max-width: 1024px) 48px, 56px"
                                    priority
                                />
                            </div>
                            <span className="font-semibold font-playfair-custom text-3xl lg:text-4xl tracking-tight text-secondary transition-colors whitespace-nowrap">
                                GLANZ
                            </span>
                        </Link>

                        <div className="flex items-center gap-3 lg:gap-4 flex-1 justify-end max-w-4xl">
                            <SearchBar className="flex-1 max-w-md relative" />
                            <HeaderUserActions 
                                showAccountMenu={showAccountMenu}
                                setShowAccountMenu={setShowAccountMenu}
                                setShowSignOutModal={setShowSignOutModal}
                                signOutIsPending={signOutMutation.isPending}
                                accountMenuRef={accountMenuRef}
                            />
                        </div>
                    </div>
                </div>
            </header>

            <SignOutConfirmationModal
                isOpen={showSignOutModal}
                onClose={() => setShowSignOutModal(false)}
                onConfirm={handleSignOut}
                isLoading={signOutMutation.isPending}
            />
        </>
    );
}
