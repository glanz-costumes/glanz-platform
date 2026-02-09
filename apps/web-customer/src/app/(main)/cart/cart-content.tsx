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
    const [vendorData, setVendorData] = useState<Record<string, { name: string; slug: string }>>({});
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
    // Optimized to avoid infinite loops and unnecessary fetches
    const fetchedVendorIds = useRef<Set<string>>(new Set());
    
    useEffect(() => {
        const vendorIds = Array.from(
            new Set(
                storeItems
                    .map((item) => item.vendorId)
                    .filter((id): id is string => Boolean(id)),
            ),
        );

        const missingVendorIds = vendorIds.filter((id) => !vendorData[id] && !fetchedVendorIds.current.has(id));
        if (missingVendorIds.length === 0) return;

        // Mark as "fetching" to prevent parallel redundant requests
        missingVendorIds.forEach(id => fetchedVendorIds.current.add(id));

        const fetchVendors = async () => {
            const supabase = createBrowserClient();
            const { data, error } = await supabase
                .from("vendors")
                .select("id, store_name, store_slug")
                .in("id", missingVendorIds);

            if (error || !data) {
                // Remove from "fetching" on error so it can be retried if needed
                missingVendorIds.forEach(id => fetchedVendorIds.current.delete(id));
                return;
            }

            setVendorData((prev) => {
                const next = { ...prev };
                for (const vendor of data) {
                    next[vendor.id] = { name: vendor.store_name, slug: vendor.store_slug };
                }
                return next;
            });
        };

        fetchVendors();
    }, [storeItems, vendorData]);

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
            const dataFromCache = group.vendorId !== "unknown" ? vendorData[group.vendorId] : undefined;

            return {
                ...group,
                vendorName:
                    dataFromCache?.name ||
                    nameFromState ||
                    (group.vendorId === "unknown" ? "Other items" : "Seller"),
                vendorSlug: dataFromCache?.slug,
                subtotal: groupSubtotal,
            };
        });
    }, [visibleItems, vendorData]);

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
            <div className="border-b border-gray-100 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
                <div className="container mx-auto px-4 sm:px-6 py-3 sm:py-4">
                    <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 tracking-tight">
                        Shopping Cart
                    </h1>
                    <p className="text-gray-500 text-[10px] sm:text-xs">
                        Review and manage your selected items • {storeItems.length} items
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-3 sm:px-6 py-3 sm:py-5">
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
                    {/* Cart Items List (grouped by vendor) */}
                    <div className="flex-1 space-y-4">
                        {vendorGroups.map((group) => (
                            <div key={group.vendorId} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-4">
                                <div className="bg-neutral-50/50 px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            Sold by
                                        </span>
                                        {group.vendorSlug ? (
                                            <Link
                                                href={`/vendors/${group.vendorSlug}`}
                                                className="text-sm font-bold text-gray-900 hover:text-primary transition-colors hover:underline flex items-center gap-1.5"
                                            >
                                                {group.vendorName}
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                </svg>
                                            </Link>
                                        ) : (
                                            <span className="text-sm font-bold text-gray-900">{group.vendorName}</span>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                                            Seller Subtotal
                                        </span>
                                        <span className="text-sm font-black text-primary">
                                            ₹{formatPrice(group.subtotal)}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">

                                {group.items.map((item) => (
                                    <div
                                        key={item.id}
                                        className="bg-transparent rounded-xl border border-gray-100/50 flex gap-3 sm:gap-4 transition-all hover:bg-neutral-50/30 p-2 sm:p-3"
                                    >
                                        {/* Image */}
                                        <Link
                                            href={`/products/${item.slug}`}
                                            className="relative w-20 h-24 sm:w-24 sm:h-28 md:w-28 md:h-32 shrink-0 rounded-xl overflow-hidden bg-gray-50"
                                        >
                                            <Image
                                                src={item.image}
                                                alt={item.name}
                                                fill
                                                sizes="(max-width: 640px) 80px, (max-width: 768px) 96px, 112px"
                                                className="object-cover transition-transform duration-500 hover:scale-105"
                                            />
                                        </Link>

                                        {/* Details */}
                                        <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                                            <div>
                                                <div className="flex justify-between items-start gap-2">
                                                    <h3 className="font-medium text-gray-800 text-xs sm:text-sm md:text-base leading-tight line-clamp-2">
                                                        {item.name}
                                                    </h3>
                                                    <button
                                                        onClick={() => confirmDelete(item.id)}
                                                        className="cursor-pointer text-gray-300 hover:text-red-500 transition-colors p-1 -mt-1 -mr-1 shrink-0"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                    </button>
                                                </div>
                                                <div className="flex flex-wrap gap-1 mt-1 text-[10px] sm:text-xs text-gray-500">
                                                    {[
                                                        item.size && <span>Size: <span className="text-gray-900 font-medium">{item.size}</span></span>,
                                                        item.color && <span>Color: <span className="text-gray-900 font-medium">{item.color}</span></span>,
                                                        item.material && <span>Material: <span className="text-gray-900 font-medium">{item.material}</span></span>,
                                                        item.style && <span>Style: <span className="text-gray-900 font-medium">{item.style}</span></span>,
                                                    ].filter(Boolean).map((node, i, arr) => (
                                                        <span key={i} className="flex items-center">
                                                            {node}
                                                            {i < arr.length - 1 && <span className="mx-1 text-gray-300">|</span>}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-4 mt-2">
                                                {/* Quantity Control */}
                                                <div className="flex flex-col gap-0.5">
                                                    {(item.stock ?? 0) === 0 ? (
                                                        <div className="h-7 sm:h-8 flex items-center">
                                                            <span className="text-red-600 font-bold text-[10px] sm:text-xs tracking-wider">
                                                                OUT OF STOCK
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center border border-gray-200 rounded-lg h-7 sm:h-8 overflow-hidden">
                                                            {item.quantity === 1 ? (
                                                                <button
                                                                    onClick={() => confirmDelete(item.id)}
                                                                    className="cursor-pointer w-7 sm:w-8 h-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                                                                >
                                                                    <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    onClick={() => updateQuantity(item.id, -1)}
                                                                    className="cursor-pointer w-7 sm:w-8 h-full flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-50 transition-colors"
                                                                >
                                                                    <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                                                </button>
                                                            )}
                                                            <span className="w-6 sm:w-8 text-center text-xs font-bold text-gray-900 border-x border-gray-100 h-full flex items-center justify-center">
                                                                {item.quantity}
                                                            </span>
                                                            <button
                                                                onClick={() => updateQuantity(item.id, 1)}
                                                                className="cursor-pointer w-7 sm:w-8 h-full flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-50 transition-colors"
                                                            >
                                                                <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                                            </button>
                                                        </div>
                                                    )}

                                                    {!item.isAvailable && (
                                                        <p className="text-[9px] sm:text-[10px] text-red-500 font-bold uppercase tracking-tight mt-0.5">
                                                            Unavailable
                                                        </p>
                                                    )}
                                                    {item.stock && item.quantity > item.stock && (
                                                        <p className="text-[9px] sm:text-[10px] text-red-500 font-bold uppercase tracking-tight mt-0.5">
                                                            Only {item.stock} left
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Price */}
                                                <div className="text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <span className="text-gray-900 font-bold text-sm sm:text-base md:text-lg tracking-tight">
                                                            ₹{formatPrice(item.price * item.quantity)}
                                                        </span>
                                                    </div>
                                                    {item.originalPrice && (
                                                        <div className="text-[10px] sm:text-xs text-gray-400 line-through decoration-gray-300">
                                                            ₹{formatPrice(item.originalPrice * item.quantity)}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                </div>

                                <div className="bg-neutral-50/30 px-4 py-2 flex justify-end border-t border-gray-50">
                                    <button
                                        onClick={() => handleVendorCheckout(group.vendorId)}
                                        disabled={isCheckingOut || group.items.length === 0}
                                        className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-gray-200 text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-widest hover:border-primary hover:text-primary transition-all shadow-sm active:scale-95"
                                    >
                                        Checkout this seller
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {/* Sentinel */}
                        <div ref={sentinelRef} className="h-20 w-full flex justify-center p-4">
                            {isLoadingMore && (
                                <div className="flex gap-2">
                                    <div className="w-2.5 h-2.5 bg-primary/40 rounded-full animate-pulse"></div>
                                    <div className="w-2.5 h-2.5 bg-primary/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                    <div className="w-2.5 h-2.5 bg-primary/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="lg:w-80 xl:w-[320px] shrink-0">
                        <div className="bg-background rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-xs sticky top-24">
                            <h2 className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
                                Order Summary
                            </h2>

                            <div className="space-y-2.5 mb-5">
                                <div className="flex justify-between text-xs sm:text-sm text-gray-600">
                                    <span>Subtotal</span>
                                    <span className="font-bold text-gray-900">₹{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-xs sm:text-sm text-gray-600">
                                    <span>Shipping</span>
                                    {shipping === 0 ? (
                                        <span className="text-green-600 font-bold">FREE</span>
                                    ) : (
                                        <span className="font-bold text-gray-900">₹{shipping}</span>
                                    )}
                                </div>
                                <div className="pt-3 border-t border-dashed border-gray-200 flex justify-between items-center">
                                    <span className="font-bold text-sm sm:text-base text-gray-900">Total Payable</span>
                                    <span className="font-bold text-lg sm:text-xl text-primary">₹{formatPrice(total)}</span>
                                </div>
                            </div>
                            
                            <button
                                onClick={handleCheckout}
                                disabled={isCheckingOut || storeItems.length === 0}
                                className="cursor-pointer w-full h-11 sm:h-12 bg-primary text-white font-bold text-xs sm:text-sm uppercase tracking-widest rounded-full shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                            >
                                {isCheckingOut ? (
                                    <div className="flex gap-1.5">
                                        <div className="w-2 h-2 bg-white/40 rounded-full animate-pulse"></div>
                                        <div className="w-2 h-2 bg-white/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                        <div className="w-2 h-2 bg-white/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                                    </div>
                                ) : (
                                    <>
                                        Proceed to Checkout
                                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
                                    className="cursor-pointer flex-1 px-3 sm:px-4 py-2 bg-transparent border border-gray-200 hover:bg-background/70 text-gray-700 text-sm sm:text-base font-bold rounded-full transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={executeDelete}
                                    className="cursor-pointer flex-1 px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-bold rounded-full transition-colors shadow-lg shadow-red-200"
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
