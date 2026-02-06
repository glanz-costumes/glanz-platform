"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, Minus, Plus, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCartStore, CartItem } from "@/stores/use-cart-store";
import { formatPrice } from "@/lib/formatters";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { createBrowserClient } from "@glanz/supabase-client";

interface CartContentProps {
    initialItems?: CartItem[];
}

const ITEMS_PER_PAGE = 8;

export default function CartContent({ initialItems }: CartContentProps) {
    const router = useRouter();
    const {
        items: storeItems,
        removeItem,
        updateQuantity,
        getTotalPrice,
        setCheckoutItems,
        fetchCart,
        isLoading,
    } = useCartStore();
    const [vendorNames, setVendorNames] = useState<Record<string, string>>({});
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

            // 4. Ensure all items are from a single vendor
            const knownVendorIds = Array.from(
                new Set(
                    currentItems
                        .map((item) => item.vendorId)
                        .filter((id): id is string => Boolean(id)),
                ),
            );

            if (knownVendorIds.length > 1) {
                toast.error("You have items from multiple sellers. Please checkout each seller separately.");
                setIsCheckingOut(false);
                return;
            }

            // 5. Proceed with full-cart checkout (single vendor only)
            setCheckoutItems(currentItems);
            useCartStore.getState().setIsFullCartCheckout(true);
            router.push("/checkout");
        } catch (error) {
            console.error("Checkout validation failed", error);
            toast.error("Failed to validate cart. Please try again.");
            setIsCheckingOut(false);
        }
    };

    const handleVendorCheckout = async (vendorId: string) => {
        setIsCheckingOut(true);
        try {
            // 1. Fetch latest data from server
            await fetchCart();

            // 2. Get updated items for this vendor from store
            const allItems = useCartStore.getState().items;
            const vendorItems = allItems.filter((item) => (item.vendorId || "unknown") === vendorId);

            if (vendorItems.length === 0) {
                toast.error("No items found for this seller. Please try again.");
                setIsCheckingOut(false);
                return;
            }

            // 3. Validate
            const unavailableItems = vendorItems.filter((item) => !item.isAvailable);
            const outOfStockItems = vendorItems.filter((item) => item.quantity > (item.stock || 0));

            if (unavailableItems.length > 0) {
                const names = unavailableItems.map((i) => i.name).join(", ");
                toast.error(`The following items from this seller are unavailable: ${names}`);
                setIsCheckingOut(false);
                return;
            }

            if (outOfStockItems.length > 0) {
                const names = outOfStockItems.map((i) => i.name).join(", ");
                toast.error(`The following items from this seller are out of stock: ${names}`);
                setIsCheckingOut(false);
                return;
            }

            // 4. Proceed with vendor-specific checkout
            setCheckoutItems(vendorItems);
            useCartStore.getState().setIsFullCartCheckout(false);
            router.push("/checkout");
        } catch (error) {
            console.error("Vendor checkout validation failed", error);
            toast.error("Failed to validate seller items. Please try again.");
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
            { rootMargin: "100px" },
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore, hasMore, isLoadingMore]);

    // Calculations
    const subtotal = getTotalPrice();
    const shipping = subtotal > 1999 ? 0 : 99;
    const total = subtotal + shipping;

    const { isInitialized } = useCartStore();

    // Resolve vendor names for items that have vendorId but no vendorName
    useEffect(() => {
        const supabase = createBrowserClient();

        const fetchVendors = async () => {
            const vendorIds = Array.from(
                new Set(
                    storeItems
                        .map((item) => item.vendorId)
                        .filter((id): id is string => Boolean(id)),
                ),
            );

            const missingVendorIds = vendorIds.filter((id) => !vendorNames[id]);
            if (missingVendorIds.length === 0) return;

            const { data, error } = await supabase
                .from("vendors")
                .select("id, store_name")
                .in("id", missingVendorIds);

            if (error || !data) {
                // Fail silently; we can still show groups without names
                return;
            }

            setVendorNames((prev) => {
                const next = { ...prev };
                for (const vendor of data) {
                    next[vendor.id] = vendor.store_name;
                }
                return next;
            });
        };

        fetchVendors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [storeItems]);

    const vendorGroups = useMemo(() => {
        const groups = new Map<
            string,
            {
                vendorId: string;
                items: CartItem[];
            }
        >();

        visibleItems.forEach((item) => {
            const key = item.vendorId || "unknown";
            const existing = groups.get(key);
            if (existing) {
                existing.items.push(item);
            } else {
                groups.set(key, {
                    vendorId: key,
                    items: [item],
                });
            }
        });

        return Array.from(groups.values()).map((group) => {
            const groupSubtotal = group.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
            const anyItem = group.items[0];
            const nameFromState = anyItem.vendorName;
            const nameFromCache = group.vendorId !== "unknown" ? vendorNames[group.vendorId] : undefined;

            return {
                ...group,
                vendorName:
                    nameFromCache ||
                    nameFromState ||
                    (group.vendorId === "unknown" ? "Other items" : "Seller"),
                subtotal: groupSubtotal,
            };
        });
    }, [visibleItems, vendorNames]);

    if (!isInitialized || (isLoading && storeItems.length === 0)) {
        return (
            <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10 animate-pulse">
                {/* Header Skeleton */}
                <div className="mb-6 sm:mb-8">
                    <div className="h-8 sm:h-10 bg-gray-200 rounded w-48 sm:w-64 mb-2"></div>
                    <div className="h-4 sm:h-5 bg-gray-200 rounded w-full max-w-md"></div>
                </div>

                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
                    {/* Cart Items Skeleton */}
                    <div className="flex-1 space-y-4">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="flex gap-4 p-4 border border-gray-100 rounded-xl sm:rounded-2xl">
                                <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gray-200 rounded-lg shrink-0"></div>
                                <div className="flex-1 space-y-3 py-1">
                                    <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Order Summary Skeleton */}
                    <div className="lg:w-96 shrink-0 h-fit">
                        <div className="bg-gray-50 rounded-xl sm:rounded-2xl p-6 space-y-6">
                            <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
                            <div className="space-y-3">
                                <div className="flex justify-between">
                                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                                </div>
                                <div className="flex justify-between">
                                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                                </div>
                            </div>
                            <div className="h-px bg-gray-200 my-4"></div>
                            <div className="flex justify-between items-center mb-6">
                                <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                                <div className="h-6 bg-gray-200 rounded w-20"></div>
                            </div>
                            <div className="h-12 bg-gray-200 rounded-xl w-full"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (storeItems.length === 0) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 sm:p-6 text-center">
                <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full flex items-center justify-center mb-4 sm:mb-6">
                    <svg
                        className="w-8 h-8 sm:w-10 sm:h-10 text-gray-300"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                        />
                    </svg>
                </div>
                <h1 className="text-xl sm:text-2xl md:text-4xl font-bold text-gray-900 mb-2">Your cart is empty</h1>
                <p className="text-sm sm:text-base text-gray-500 mb-6 sm:mb-8 max-w-sm">
                    {"Looks like you haven't added anything to your cart yet."}
                </p>
                <Link
                    href="/"
                    className="px-6 sm:px-8 py-2.5 sm:py-3 bg-primary text-white font-bold text-base sm:text-lg rounded-xl shadow-lg shadow-(--primary)/20 hover:bg-(--primary)/90 transition-all"
                >
                    Start Shopping
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-background sm:min-h-screen min-h-[calc(50vh-4rem)]">
            {/* Header / Title Area */}
            <div className="border-b border-gray-200">
                <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                    <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold text-gray-900 mb-1 sm:mb-2">
                        Shopping Cart
                    </h1>
                    <p className="text-gray-600 text-xs sm:text-sm md:text-base">Review and manage your selected items.</p>
                </div>
            </div>

            <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 md:py-8">
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-8">
                    {/* Cart Items List (grouped by vendor) */}
                    <div className="flex-1 space-y-4 sm:space-y-6">
                        {vendorGroups.map((group) => (
                            <div key={group.vendorId} className="space-y-3 sm:space-y-4">
                                <div className="flex items-center justify-between px-1 sm:px-0">
                                    <div className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wide">
                                        {group.vendorName}
                                    </div>
                                    <div className="text-xs sm:text-sm text-gray-500">
                                        Subtotal:{" "}
                                        <span className="font-semibold text-gray-900">
                                            ₹{formatPrice(group.subtotal)}
                                        </span>
                                    </div>
                                </div>

                                {group.items.map((item) => (
                                    <div
                                        key={item.id}
                                        className="bg-background rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-6 border border-gray-100 shadow-sm flex gap-3 sm:gap-4 md:gap-6"
                                    >
                                        {/* Image */}
                                        <Link
                                            href={`/products/${item.slug}`}
                                            className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-32 md:h-32 shrink-0 rounded-lg sm:rounded-xl overflow-hidden"
                                        >
                                            <Image
                                                src={item.image}
                                                alt={item.name}
                                                fill
                                                sizes="(max-width: 640px) 80px, (max-width: 768px) 96px, 128px"
                                                className="object-cover"
                                            />
                                        </Link>

                                        {/* Details */}
                                        <div className="flex-1 flex flex-col justify-between min-w-0">
                                            <div>
                                                <div className="flex justify-between items-start gap-2">
                                                    <h3 className="font-bold text-gray-900 text-sm sm:text-base md:text-lg line-clamp-2">
                                                        {item.name}
                                                    </h3>
                                                    <button
                                                        onClick={() => confirmDelete(item.id)}
                                                        className="cursor-pointer text-gray-400 hover:text-red-500 transition-colors p-0.5 sm:p-1 shrink-0"
                                                    >
                                                        <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                                                    </button>
                                                </div>
                                                <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-1 sm:mt-1.5">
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
                                                        <p className="text-xs sm:text-sm text-gray-500">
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

                                            <div className="flex flex-wrap items-end justify-between gap-2 sm:gap-4 mt-3 sm:mt-4">
                                                {/* Quantity Control */}
                                                <div className="flex flex-col gap-0.5 sm:gap-1">
                                                    {(item.stock ?? 0) === 0 ? (
                                                        <div className="h-8 sm:h-9 flex items-center">
                                                            <span className="text-red-600 font-semibold text-xs sm:text-sm">
                                                                NO STOCK
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center border border-gray-200 rounded-lg h-8 sm:h-9">
                                                            {item.quantity === 1 ? (
                                                                <button
                                                                    onClick={() => confirmDelete(item.id)}
                                                                    className="cursor-pointer w-8 sm:w-9 h-full flex items-center justify-center text-gray-500 hover:text-red-500 transition-colors"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    onClick={() => updateQuantity(item.id, -1)}
                                                                    className="cursor-pointer w-8 sm:w-9 h-full flex items-center justify-center text-gray-500 hover:text-primary transition-colors"
                                                                >
                                                                    <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                                </button>
                                                            )}
                                                            <span className="w-6 sm:w-8 text-center text-xs sm:text-sm font-semibold text-gray-900">
                                                                {item.quantity}
                                                            </span>
                                                            <button
                                                                onClick={() => updateQuantity(item.id, 1)}
                                                                className="cursor-pointer w-8 sm:w-9 h-full flex items-center justify-center text-gray-500 hover:text-primary transition-colors"
                                                            >
                                                                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                            </button>
                                                        </div>
                                                    )}

                                                    {!item.isAvailable && (
                                                        <p className="text-[9px] sm:text-[10px] text-red-500 font-medium">
                                                            Product not available
                                                        </p>
                                                    )}
                                                    {item.quantity > (item.stock || 0) && (
                                                        <p className="text-[9px] sm:text-[10px] text-red-500 font-medium">
                                                            Only {item.stock ?? 0} left
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Price */}
                                                <div className="text-right">
                                                    <div className="font-bold text-base sm:text-lg text-gray-900">
                                                        ₹{formatPrice(item.price * item.quantity)}
                                                    </div>
                                                    {item.originalPrice && (
                                                        <div className="text-xs sm:text-sm text-gray-400 line-through">
                                                            ₹{formatPrice(item.originalPrice * item.quantity)}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                <div className="flex justify-end pt-1 sm:pt-2">
                                    <button
                                        onClick={() => handleVendorCheckout(group.vendorId)}
                                        disabled={isCheckingOut || group.items.length === 0}
                                        className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs sm:text-sm font-medium text-gray-700 hover:border-primary hover:text-primary transition-colors"
                                    >
                                        Checkout this seller
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {/* Sentinel */}
                        <div ref={sentinelRef} className="h-4 w-full flex justify-center p-4">
                            {isLoadingMore && <Loader2 className="w-6 h-6 animate-spin text-primary" />}
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="lg:w-80 xl:lg:w-96 shrink-0">
                        <div className="bg-background rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-sm sticky top-24">
                            <h2 className="font-bold text-base sm:text-lg text-gray-900 mb-4 sm:mb-6">Order Summary</h2>

                            <div className="space-y-3 sm:space-y-4 mb-4 sm:mb-6">
                                <div className="flex justify-between text-sm sm:text-base text-gray-600">
                                    <span>Subtotal</span>
                                    <span className="font-medium text-gray-900">₹{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-sm sm:text-base text-gray-600">
                                    <span>Shipping</span>
                                    {shipping === 0 ? (
                                        <span className="text-green-600 font-medium">Free</span>
                                    ) : (
                                        <span className="font-medium text-gray-900">₹{shipping}</span>
                                    )}
                                </div>
                                <div className="pt-3 sm:pt-4 border-t border-gray-100 flex justify-between items-center">
                                    <span className="font-bold text-base sm:text-lg text-gray-900">Total</span>
                                    <span className="font-bold text-lg sm:text-xl text-primary">₹{formatPrice(total)}</span>
                                </div>
                            </div>
                            <button
                                onClick={handleCheckout}
                                disabled={isCheckingOut || storeItems.length === 0}
                                className="cursor-pointer w-full h-12 sm:h-14 bg-primary text-white font-bold text-base sm:text-lg rounded-xl shadow-lg shadow-(--primary)/20 hover:bg-(--primary)/90 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                            >
                                {isCheckingOut ? (
                                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                                ) : (
                                    <>
                                        Proceed to Checkout
                                        <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </>
                                )}
                            </button>

                            <div className="mt-4 sm:mt-6 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-gray-400">
                                <svg
                                    className="w-3.5 h-3.5 sm:w-4 sm:h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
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
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4">
                    <div className="bg-background rounded-xl sm:rounded-2xl p-4 sm:p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 duration-200">
                        <div className="flex flex-col items-center text-center">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-red-50 flex items-center justify-center mb-3 sm:mb-4 text-red-500">
                                <Trash2 className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1.5 sm:mb-2">Remove Item?</h3>
                            <p className="text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6">
                                Are you sure you want to remove this item from your cart?
                            </p>
                            <div className="flex gap-2 sm:gap-3 w-full">
                                <button
                                    onClick={() => setItemToDelete(null)}
                                    className="cursor-pointer flex-1 px-3 sm:px-4 py-2 bg-transparent border border-gray-200 hover:bg-background/70 text-gray-700 text-sm sm:text-base font-medium rounded-lg sm:rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={executeDelete}
                                    className="cursor-pointer flex-1 px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-medium rounded-lg sm:rounded-xl transition-colors shadow-lg shadow-red-200"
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
