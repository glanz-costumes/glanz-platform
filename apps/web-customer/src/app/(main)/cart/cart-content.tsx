"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, Minus, Plus, ArrowRight, Loader2 } from "lucide-react";
import { useCartStore, CartItem } from "@/stores/use-cart-store";
import { formatPrice } from "@/lib/formatters";
import { useState, useRef, useEffect, useCallback } from "react";

interface CartContentProps {
    initialItems?: CartItem[];
}

const ITEMS_PER_PAGE = 8;

export default function CartContent({ initialItems }: CartContentProps) {
    const router = useRouter();
    const { items: storeItems, removeItem, updateQuantity, getTotalPrice, setCheckoutItems } = useCartStore();

    // Hydrate store from server data if available and not handled by persist logic effectively
    const hydratedRef = useRef(false);
    useEffect(() => {
        if (initialItems && !hydratedRef.current) {
            useCartStore.setState({ items: initialItems });
            hydratedRef.current = true;
        }
    }, [initialItems]);

    // Pagination state (Visual only)
    const [page, setPage] = useState(1);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);

    // Derived state for display
    const visibleCount = page * ITEMS_PER_PAGE;
    const visibleItems = storeItems.slice(0, visibleCount);
    const hasMore = storeItems.length > visibleCount;

    // Load more handler
    const loadMore = useCallback(() => {
        if (isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);
        // Simulate network delay for better UX feel or just set immediately
        setTimeout(() => {
            setPage((p) => p + 1);
            setIsLoadingMore(false);
        }, 300);
    }, [hasMore, isLoadingMore]);

    // Intersection Observer
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
                    loadMore();
                }
            },
            { rootMargin: "100px" }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore, hasMore, isLoadingMore]);

    // Calculations
    const subtotal = getTotalPrice();
    const shipping = subtotal > 1999 ? 0 : 99;
    const total = subtotal + shipping;

    if (storeItems.length === 0) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
                <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                    <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                        />
                    </svg>
                </div>
                <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2">Your cart is empty</h1>
                <p className="text-gray-500 mb-8 max-w-sm">{"Looks like you haven't added anything to your cart yet."}</p>
                <Link
                    href="/"
                    className="px-8 py-3 bg-[var(--primary)] text-white font-bold text-lg rounded-xl shadow-lg shadow-[var(--primary)]/20 hover:bg-[var(--primary)]/90 transition-all"
                >
                    Start Shopping
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 min-h-screen">
            <div className="container mx-auto px-6 py-6 md:py-12">
                <h1 className="text-2xl md:text-5xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Cart Items List */}
                    <div className="flex-1 space-y-4">
                        {visibleItems.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white rounded-2xl p-4 md:p-6 border border-gray-100 shadow-sm flex gap-4 md:gap-6"
                            >
                                {/* Image */}
                                <div className="relative w-24 h-24 md:w-32 md:h-32 shrink-0 rounded-xl overflow-hidden bg-gray-100">
                                    <Image
                                        src={item.image}
                                        alt={item.name}
                                        fill
                                        sizes="(max-width: 768px) 96px, 128px"
                                        className="object-cover"
                                    />
                                </div>

                                {/* Details */}
                                <div className="flex-1 flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-start gap-2">
                                            <h3 className="font-bold text-gray-900 md:text-lg line-clamp-1">{item.name}</h3>
                                            <button
                                                onClick={() => removeItem(item.id)}
                                                className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                        <p className="text-sm text-gray-500 mt-1">{item.variant}</p>
                                    </div>

                                    <div className="flex flex-wrap items-end justify-between gap-4 mt-4">
                                        {/* Quantity Control */}
                                        <div className="flex items-center border border-gray-200 rounded-lg h-9">
                                            <button
                                                onClick={() => updateQuantity(item.id, -1)}
                                                className="w-9 h-full flex items-center justify-center text-gray-500 hover:text-[var(--primary)] transition-colors"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <span className="w-8 text-center text-sm font-semibold text-gray-900">
                                                {item.quantity}
                                            </span>
                                            <button
                                                onClick={() => updateQuantity(item.id, 1)}
                                                className="w-9 h-full flex items-center justify-center text-gray-500 hover:text-[var(--primary)] transition-colors"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>

                                        {/* Price */}
                                        <div className="text-right">
                                            <div className="font-bold text-lg text-gray-900">
                                                ₹{formatPrice(item.price * item.quantity)}
                                            </div>
                                            {item.originalPrice && (
                                                <div className="text-sm text-gray-400 line-through">
                                                    ₹{formatPrice(item.originalPrice * item.quantity)}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Sentinel */}
                        <div ref={sentinelRef} className="h-4 w-full flex justify-center p-4">
                            {isLoadingMore && <Loader2 className="w-6 h-6 animate-spin text-primary" />}
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="lg:w-96 shrink-0">
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm sticky top-24">
                            <h2 className="font-bold text-lg text-gray-900 mb-6">Order Summary</h2>

                            <div className="space-y-4 mb-6">
                                <div className="flex justify-between text-gray-600">
                                    <span>Subtotal</span>
                                    <span className="font-medium text-gray-900">₹{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-gray-600">
                                    <span>Shipping</span>
                                    {shipping === 0 ? (
                                        <span className="text-green-600 font-medium">Free</span>
                                    ) : (
                                        <span className="font-medium text-gray-900">₹{shipping}</span>
                                    )}
                                </div>
                                <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                                    <span className="font-bold text-lg text-gray-900">Total</span>
                                    <span className="font-bold text-xl text-[var(--primary)]">₹{formatPrice(total)}</span>
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    setCheckoutItems(storeItems); // Checkout ALL items, not just visible
                                    useCartStore.getState().setIsFullCartCheckout(true);
                                    router.push("/checkout");
                                }}
                                className="w-full h-14 bg-[var(--primary)] text-white font-bold text-lg rounded-xl shadow-lg shadow-[var(--primary)]/20 hover:bg-[var(--primary)]/90 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                            >
                                Proceed to Checkout
                                <ArrowRight className="w-5 h-5" />
                            </button>

                            <div className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-400">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                                    />
                                </svg>
                                Secure Checkout
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
