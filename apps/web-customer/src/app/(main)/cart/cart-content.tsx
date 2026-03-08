"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, Minus, Plus, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCartStore, CartItem } from "@/stores/use-cart-store";
import { formatPrice } from "@/lib/formatters";
import { useState, useRef, useEffect, useCallback, useMemo, Fragment } from "react";
import { createBrowserClient } from "@glanz/supabase-client";
import { EmptyState } from "@/components/ui/empty-state";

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
        validateInventory,
        isLoading,
    } = useCartStore();
    const [vendorData, setVendorData] = useState<Record<string, { name: string; slug: string; shippingCharge?: number; freeShippingThreshold?: number }>>({});
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<string | null>(null);
    const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);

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

            // 4. Determine items to checkout based on selection
            const targetVendorId = selectedVendorId || (vendorGroups[0]?.vendorId);
            const itemsToCheckout = targetVendorId 
                ? currentItems.filter(item => (item.vendorId || "unknown") === targetVendorId)
                : currentItems;

            if (itemsToCheckout.length === 0) {
                toast.error("No items found for the selected seller.");
                setIsCheckingOut(false);
                return;
            }

            // 5. Proceed with checkout for selected vendor
            setCheckoutItems(itemsToCheckout);
            useCartStore.getState().setIsFullCartCheckout(false);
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
        // Also validate inventory on mount to catch any recent deletions
        validateInventory();
    }, [initialItems, validateInventory]);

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
        setPage((p) => p + 1);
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

    // Calculations logic moved after vendorGroups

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
                .select("id, store_name, store_slug, shipping_charge, free_shipping_threshold")
                .in("id", missingVendorIds);

            if (error || !data) {
                // Remove from "fetching" on error so it can be retried if needed
                missingVendorIds.forEach(id => fetchedVendorIds.current.delete(id));
                return;
            }

            setVendorData((prev) => {
                const next = { ...prev };
                for (const vendor of data) {
                    next[vendor.id] = { 
                        name: vendor.store_name, 
                        slug: vendor.store_slug,
                        shippingCharge: vendor.shipping_charge,
                        freeShippingThreshold: vendor.free_shipping_threshold
                    };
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
                shippingCharge: dataFromCache?.shippingCharge,
                freeShippingThreshold: dataFromCache?.freeShippingThreshold,
            };
        });
    }, [visibleItems, vendorData]);

    // Initialize and maintain selected vendor
    useEffect(() => {
        if (vendorGroups.length === 0) {
            if (selectedVendorId !== null) setSelectedVendorId(null);
            return;
        }

        // If nothing selected, or current selection is no longer in groups, select first
        const isCurrentValid = vendorGroups.some(g => g.vendorId === selectedVendorId);
        if (!selectedVendorId || !isCurrentValid) {
            setSelectedVendorId(vendorGroups[0].vendorId);
        }
    }, [vendorGroups, selectedVendorId]);

    // Calculations
    const selectedGroup = vendorGroups.find(g => g.vendorId === (selectedVendorId || vendorGroups[0]?.vendorId));
    const subtotal = selectedGroup ? selectedGroup.subtotal : 0;
    const shippingCharge = selectedGroup?.shippingCharge;
    const freeShippingThreshold = selectedGroup?.freeShippingThreshold;
    
    const isShippingLoading = shippingCharge === undefined;
    const shipping = isShippingLoading ? 0 : (subtotal > (freeShippingThreshold ?? 0) || subtotal === 0) ? 0 : (shippingCharge ?? 0);
    const total = subtotal + shipping;

    if (!isInitialized) {
        return (
            <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10">
                {/* Header Skeleton */}
                <div className="mb-6 sm:mb-8">
                    <div className="h-8 sm:h-10 bg-gray-200 rounded w-48 sm:w-64 mb-2"></div>
                    <div className="h-4 sm:h-5 bg-gray-200 rounded w-full max-w-md"></div>
                </div>

                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
                    {/* Cart Items Skeleton */}
                    <div className="flex-1 space-y-4">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="flex gap-4 p-4 border border-gray-100 rounded-lg">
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
                        <div className="bg-gray-50 rounded-lg p-6 space-y-6">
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
                            <div className="h-12 bg-gray-200 rounded-lg w-full"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (storeItems.length === 0) {
        return (
            <div className="container mx-auto px-4 sm:px-6 py-20">
                <EmptyState
                    title="Your cart is empty"
                    description="Looks like you haven't added anything to your cart yet. Explore our collection and find something you love."
                    actionLabel="Start Shopping"
                    actionHref="/products"
                />
            </div>
        );
    }

    return (
        <div className="bg-background sm:min-h-screen min-h-[calc(50vh-4rem)]">
            {/* Header / Title Area */}
            <div className="border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-20 py-4 sm:py-6 md:py-8">
                <div className="container mx-auto px-4 sm:px-6">
                    <h1 className="text-[clamp(1.25rem,4vw,2.25rem)] font-black font-playfair-custom text-gray-900 tracking-tight leading-none">
                        Shopping Cart
                    </h1>
                    <p className="text-gray-500 text-[9px] sm:text-xs font-black uppercase tracking-[0.15em] mt-1.5 sm:mt-2 opacity-60">
                        {storeItems.length} items selected
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-4 sm:px-6 py-2 sm:py-6 md:py-8">
                <div className="flex flex-col lg:flex-row gap-2 sm:gap-6 md:gap-8">
                    {/* Cart Items List (grouped by vendor) */}
                    <div className="flex-1 space-y-4 md:space-y-5">
                        {vendorGroups.map((group) => (
                            <div 
                                key={group.vendorId} 
                                onClick={() => setSelectedVendorId(group.vendorId)}
                                className={`bg-white rounded-[2rem] border transition-all cursor-pointer overflow-hidden mb-3 ${
                                    selectedVendorId === group.vendorId 
                                    ? "border-primary shadow-lg ring-1 ring-primary/20" 
                                    : "border-gray-100 shadow-sm opacity-80"
                                }`}
                            >
                                <div className={`px-3 sm:px-4 py-2 sm:py-3 border-b flex items-center justify-between ${
                                    selectedVendorId === group.vendorId ? "bg-primary/5 border-primary/10" : "bg-neutral-50/50 border-gray-100"
                                }`}>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                            selectedVendorId === group.vendorId 
                                            ? "border-primary bg-primary" 
                                            : "border-gray-300 bg-white"
                                        }`}>
                                            {selectedVendorId === group.vendorId && (
                                                <div className="w-1.5 h-1.5 bg-white rounded-full" />
                                            )}
                                        </div>
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">
                                                Seller
                                            </span>
                                            {group.vendorSlug ? (
                                                <Link
                                                    href={`/vendors/${group.vendorSlug}`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="text-sm font-black text-gray-900 hover:text-primary transition-colors hover:underline flex items-center gap-1.5"
                                                >
                                                    {group.vendorName}
                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                    </svg>
                                                </Link>
                                            ) : (
                                                <span className="text-sm font-black text-gray-900">{group.vendorName}</span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block leading-none">
                                            Subtotal
                                        </span>
                                        <span className="text-sm font-black text-primary">
                                            ₹{formatPrice(group.subtotal)}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">
                                    {group.items.map((item) => {
                                        return (
                                        <div
                                            key={item.id}
                                            className="bg-transparent rounded-lg border border-gray-100/50 flex gap-3 sm:gap-4 transition-all hover:bg-neutral-50/30 p-2 sm:p-3"
                                        >
                                            {/* Image */}
                                            <Link
                                                href={`/products/${item.slug}`}
                                                className="relative w-20 h-28 sm:w-28 sm:h-36 md:w-32 md:h-40 shrink-0 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200/50"
                                            >
                                                    <Image
                                                        src={item.image || ""}
                                                        alt={item.name}
                                                        fill
                                                        sizes="128px"
                                                        className="object-cover transition-transform duration-700 hover:scale-110"
                                                        priority={true}
                                                        loading="eager"
                                                    />
                                            </Link>

                                            {/* Details */}
                                            <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                                                <div>
                                                    <div className="flex justify-between items-start gap-2">
                                                        <h3 className="font-black font-playfair-custom text-gray-900 text-[clamp(0.75rem,3vw,1.125rem)] leading-tight line-clamp-2">
                                                            {item.name}
                                                        </h3>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); confirmDelete(item.id); }}
                                                            className="cursor-pointer text-red-500/60 hover:text-red-600 transition-colors p-1 -mt-1 -mr-1 shrink-0"
                                                            aria-label={`Remove ${item.name} from cart`}
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                    {!item.isAvailable && (
                                                        <div className="mt-1.5 flex items-center gap-1.5">
                                                            <span className="px-1.5 py-0.5 bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest rounded-md border border-red-100 flex items-center gap-1">
                                                                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                                Unavailable
                                                            </span>
                                                            <span className="text-[10px] font-medium text-red-400">This item is no longer available</span>
                                                        </div>
                                                    )}
                                                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2.5">
                                                        {[
                                                            item.size && <span key="size" className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-primary/70 bg-primary/5 px-2 py-0.5 rounded-md">Size: <span className="text-gray-900">{item.size}</span></span>,
                                                            item.color && <span key="color" className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-primary/70 bg-primary/5 px-2 py-0.5 rounded-md">Color: <span className="text-gray-900">{item.color}</span></span>,
                                                        ].filter(Boolean).map((node, i, arr) => (
                                                            <Fragment key={i}>
                                                                {node}
                                                            </Fragment>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between mt-auto">
                                                    {/* Quantity Control */}
                                                    <div className={`flex items-center border border-gray-200 rounded-lg h-7 sm:h-8 overflow-hidden ${!item.isAvailable ? "opacity-30 grayscale pointer-events-none" : ""}`}>
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, -1); }}
                                                            disabled={!item.isAvailable}
                                                            className="w-7 sm:w-8 h-full flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-50 transition-colors disabled:opacity-50"
                                                            aria-label="Decrease quantity"
                                                        >
                                                            <Minus className="w-3 h-3" />
                                                        </button>
                                                        <span className="w-6 sm:w-8 text-center text-[10px] sm:text-xs font-black text-gray-900 border-x border-gray-50 h-full flex items-center justify-center" aria-live="polite">
                                                            {item.quantity}
                                                        </span>
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, 1); }}
                                                            disabled={!item.isAvailable}
                                                            className="w-7 sm:w-8 h-full flex items-center justify-center text-gray-400 hover:text-primary hover:bg-gray-50 transition-colors disabled:opacity-50"
                                                            aria-label="Increase quantity"
                                                        >
                                                            <Plus className="w-3 h-3" />
                                                        </button>
                                                    </div>

                                                    {/* Price */}
                                                    <div className="text-right">
                                                        <span className="text-sm sm:text-base md:text-lg font-black text-gray-900 tracking-tight leading-none block">
                                                            ₹{formatPrice(item.price * item.quantity)}
                                                        </span>
                                                        {item.originalPrice && (
                                                            <span className="text-[9px] sm:text-[10px] text-gray-400 line-through decoration-gray-300 mt-0.5 block">
                                                                ₹{formatPrice(item.originalPrice * item.quantity)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}

                        {/* Sentinel */}
                        <div ref={sentinelRef} className="h-4 w-full flex justify-center p-0">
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
                    <div className="lg:w-80 xl:w-[360px] shrink-0">
                        <div className="bg-white rounded-[2rem] p-5 sm:p-6 md:p-8 border border-gray-100 shadow-lg sticky top-28">
                            <h2 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight mb-6 sm:mb-8 border-b border-gray-100 pb-4">
                                Order Summary
                            </h2>

                            <div className="space-y-4 mb-8">
                                <div className="flex justify-between text-xs sm:text-sm md:text-base text-gray-500 font-medium">
                                    <span>Subtotal</span>
                                    <span className="font-bold text-gray-900">₹{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-xs sm:text-sm md:text-base text-gray-500 font-medium">
                                    <span>Shipping</span>
                                    {isShippingLoading ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                                    ) : shipping === 0 ? (
                                        <span className="text-green-600 font-bold uppercase tracking-wider text-[10px] sm:text-xs bg-green-50 px-2 py-0.5 rounded-full">FREE</span>
                                    ) : (
                                        <span className="font-bold text-gray-900">₹{shipping}</span>
                                    )}
                                </div>
                                <div className="pt-4 mt-6 border-t border-gray-100 flex justify-between items-center">
                                    <div>
                                        <span className="block font-black text-xs sm:text-sm text-gray-400 uppercase tracking-widest leading-none mb-1.5">
                                            Total Amount
                                        </span>
                                        <span className="font-black text-2xl sm:text-3xl text-gray-900 tracking-tighter">
                                            ₹{formatPrice(total)}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md">
                                            GST Included
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                             <button
                                onClick={handleCheckout}
                                disabled={isCheckingOut || storeItems.length === 0}
                                className="cursor-pointer w-full h-14 bg-primary text-white font-black text-[11px] uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-primary/20 hover:bg-primary/90 hover:shadow-2xl hover:scale-[1.02] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                            >
                                {isCheckingOut ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <>
                                        Proceed to Checkout
                                        <ArrowRight className="w-4 h-4" />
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
                    <div className="bg-background rounded-lg p-4 sm:p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 duration-200">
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
                                    className="cursor-pointer flex-1 px-3 sm:px-4 py-2 bg-transparent border border-gray-200 hover:bg-background/70 text-gray-700 text-sm sm:text-base font-bold rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={executeDelete}
                                    className="cursor-pointer flex-1 px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-bold rounded-lg transition-colors shadow-lg shadow-red-200"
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
