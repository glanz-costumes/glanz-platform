"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, Minus, Plus, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCartStore, CartItem } from "@/stores/use-cart-store";
import { formatPrice } from "@/lib/formatters";
import { useState, useRef, useEffect, useCallback } from "react";

interface CartContentProps {
    initialItems?: CartItem[];
}

const ITEMS_PER_PAGE = 8;

export default function CartContent({ initialItems }: CartContentProps) {
    const router = useRouter();
    const { items: storeItems, removeItem, updateQuantity, getTotalPrice, setCheckoutItems, fetchCart } = useCartStore();
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<string | null>(null);

    const confirmDelete = (id: string) => {
        setItemToDelete(id);
    };

    const executeDelete = () => {
        if (itemToDelete) {
            removeItem(itemToDelete);
            setItemToDelete(null);
            toast.success("Item removed from cart");
        }
    };

    const handleCheckout = async () => {
        setIsCheckingOut(true);
        try {
            // 1. Fetch latest data from server
            await fetchCart();

            // 2. Get updated items from store
            const currentItems = useCartStore.getState().items;

            // 3. Validate
            const unavailableItems = currentItems.filter((item) => !item.isAvailable);
            const outOfStockItems = currentItems.filter((item) => item.quantity > (item.stock || 0));

            if (unavailableItems.length > 0) {
                const names = unavailableItems.map((i) => i.name).join(", ");
                toast.error(`The following items are unavailable: ${names}`);
                setIsCheckingOut(false);
                return;
            }

            if (outOfStockItems.length > 0) {
                const names = outOfStockItems.map((i) => i.name).join(", ");
                toast.error(`The following items are out of stock: ${names}`);
                setIsCheckingOut(false);
                return;
            }

            // 4. Proceed
            setCheckoutItems(currentItems);
            useCartStore.getState().setIsFullCartCheckout(true);
            router.push("/checkout");
        } catch (error) {
            console.error("Checkout validation failed", error);
            toast.error("Failed to validate cart. Please try again.");
            setIsCheckingOut(false);
        }
    };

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
                    className="px-8 py-3 bg-primary text-white font-bold text-lg rounded-xl shadow-lg shadow-(--primary)/20 hover:bg-(--primary)/90 transition-all"
                >
                    Start Shopping
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Header / Title Area */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-6 py-6">
                    <h1 className="text-2xl md:text-5xl font-bold text-gray-900 mb-2">Shopping Cart</h1>
                    <p className="text-gray-500 text-sm md:text-lg">Review and manage your selected items.</p>
                </div>
            </div>

            <div className="container mx-auto px-6 py-6 md:py-8">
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
                                                onClick={() => confirmDelete(item.id)}
                                                className="cursor-pointer text-gray-400 hover:text-red-500 transition-colors p-1"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                        <div className="flex flex-wrap gap-2 mt-1.5">
                                            {[
                                                item.size && `Size: ${item.size}`,
                                                item.color && `Color: ${item.color}`,
                                                item.material && `Material: ${item.material}`,
                                                item.style && `Style: ${item.style}`,
                                                !item.size &&
                                                    !item.color &&
                                                    !item.material &&
                                                    !item.style &&
                                                    item.variant &&
                                                    item.variant,
                                            ]
                                                .filter(Boolean)
                                                .join(" | ") && (
                                                <p className="text-sm text-gray-500">
                                                    {[
                                                        item.size && `Size: ${item.size}`,
                                                        item.color && `Color: ${item.color}`,
                                                        item.material && `Material: ${item.material}`,
                                                        item.style && `Style: ${item.style}`,
                                                        !item.size &&
                                                            !item.color &&
                                                            !item.material &&
                                                            !item.style &&
                                                            item.variant &&
                                                            item.variant,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(" | ")}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-end justify-between gap-4 mt-4">
                                        {/* Quantity Control */}
                                        <div className="flex flex-col gap-1">
                                            {(item.stock ?? 0) === 0 ? (
                                                <div className="h-9 flex items-center">
                                                    <span className="text-red-600 font-semibold text-sm">NO STOCK</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center border border-gray-200 rounded-lg h-9">
                                                    {item.quantity === 1 ? (
                                                        <button
                                                            onClick={() => confirmDelete(item.id)}
                                                            className="cursor-pointer w-9 h-full flex items-center justify-center text-gray-500 hover:text-red-500 transition-colors"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => updateQuantity(item.id, -1)}
                                                            className="cursor-pointer w-9 h-full flex items-center justify-center text-gray-500 hover:text-primary transition-colors"
                                                        >
                                                            <Minus className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    <span className="w-8 text-center text-sm font-semibold text-gray-900">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        onClick={() => updateQuantity(item.id, 1)}
                                                        className="cursor-pointer w-9 h-full flex items-center justify-center text-gray-500 hover:text-primary transition-colors"
                                                    >
                                                        <Plus className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            )}

                                            {!item.isAvailable && (
                                                <p className="text-[10px] text-red-500 font-medium">
                                                    Product not available
                                                </p>
                                            )}
                                            {item.quantity > (item.stock || 0) && (
                                                <p className="text-[10px] text-red-500 font-medium">
                                                    Only {item.stock ?? 0} left
                                                </p>
                                            )}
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
                                    <span className="font-bold text-xl text-primary">₹{formatPrice(total)}</span>
                                </div>
                            </div>
                            <button
                                onClick={handleCheckout}
                                disabled={isCheckingOut || storeItems.length === 0}
                                className="cursor-pointer w-full h-14 bg-primary text-white font-bold text-lg rounded-xl shadow-lg shadow-(--primary)/20 hover:bg-(--primary)/90 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                            >
                                {isCheckingOut ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <>
                                        Proceed to Checkout
                                        <ArrowRight className="w-5 h-5" />
                                    </>
                                )}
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
                                <span>Secure Checkout</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {itemToDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 duration-200">
                        <div className="flex flex-col items-center text-center">
                            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mb-4 text-red-500">
                                <Trash2 className="w-6 h-6" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Remove Item?</h3>
                            <p className="text-sm text-gray-500 mb-6">
                                Are you sure you want to remove this item from your cart?
                            </p>
                            <div className="flex gap-3 w-full">
                                <button
                                    onClick={() => setItemToDelete(null)}
                                    className="cursor-pointer flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={executeDelete}
                                    className="cursor-pointer flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl transition-colors shadow-lg shadow-red-200"
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
