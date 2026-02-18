"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { useWishlistStore, type WishlistItem } from "@/stores/use-wishlist-store";
import { Loader2 } from "lucide-react";
import { ProductGridSkeleton } from "@/components/product/product-skeleton";

interface WishlistContentProps {
    initialItems: WishlistItem[];
}

const ITEMS_PER_PAGE = 8;

export default function WishlistContent({ initialItems }: WishlistContentProps) {
    // We use the store mainly for actions (removeItem) to ensure global state is updated.
    // However, for the LIST itself, we use local state to support infinite scroll.
    // Caveat: If we remove an item via store action (ProductCard likely calls store.removeItem or toggleWishlist),
    // we need to reflect that in our local list.
    const { items: storeItems, isInWishlist } = useWishlistStore();

    // Infinite scroll state
    const [items, setItems] = useState<WishlistItem[]>(initialItems);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(initialItems.length >= ITEMS_PER_PAGE);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const isFirstRun = useRef(true);
    const storeInitializedRef = useRef(false);

    // Sync with server-side props initially
    useEffect(() => {
        if (!isFirstRun.current) {
            setItems(initialItems);
            setPage(1);
            setHasMore(initialItems.length >= ITEMS_PER_PAGE);
        }
        isFirstRun.current = false;
    }, [initialItems]);

    // Handle removal sync:
    // When an item is removed from the global store (e.g. by clicking heart on ProductCard),
    // we should remove it from our local list if it's there.
    // BUT ProductCard in Wishlist usually calls `toggleWishlist` or `removeItem`.
    // Since ProductCard uses `useWishlistStore` internally for the heart icon status, it should work for the visual state of the card.
    // However, for the card to *disappear* from the grid, we need to update `items`.

    // Watch store items to sync removals?
    // If we have 100 items loaded in local state, and store has all of them, and one is removed from store...
    // simpler: The ProductCard usually accepts an onRemove callback or we rely on the store.
    // The current `ProductCard` likely uses `useWishlistStore` hook internally.
    // Check `ProductCard`. It probably uses `isInWishlist` and `toggleWishlist`.

    // To make the item disappear immediately from OUR list when toggled off:
    // We can filter `items` based on `store.isInWishlist`.
    // BUT `store.items` might not contain everything if we haven't fetched all.
    // If the header fetched all, then `store.items` is the source of truth for "is in wishlist".

    // Sync removals: Filter out items that are no longer in the wishlist
    useEffect(() => {
        // Track if store has been initialized (has been populated at least once)
        if (storeItems.length > 0) {
            storeInitializedRef.current = true;
        }
        
        // Only sync if store has been initialized (to avoid clearing list on initial load)
        if (!storeInitializedRef.current) {
            return;
        }
        
        // Create a Set of store item keys (productId + colorId) for efficient lookup
        const storeItemKeys = new Set(
            storeItems.map((item) => `${item.productId}-${item.colorId || 'no-color'}`)
        );
        
        // Filter out items that are no longer in the store
        setItems((prev) => {
            return prev.filter((item) => {
                const itemKey = `${item.productId}-${item.colorId || 'no-color'}`;
                return storeItemKeys.has(itemKey);
            });
        });
    }, [storeItems]);

    // ACTUALLY: The safest way without race conditions with the global store loading
    // is to trusting the user interaction.
    // But since `ProductCard` encapsulates the "Heart" button logic, we can't easily intercept the click
    // unless `ProductCard` accepts a callback or we wrap it.
    // If `ProductCard` updates the store, the `storeItems` changes.
    // If we rely on `storeItems` to filter `items`, we need `storeItems` to be fully loaded.
    // The `Header` loads `fetchWishlist`.

    const loadMore = useCallback(async () => {
        if (isLoadingMore || !hasMore) return;

        setIsLoadingMore(true);
        const nextPage = page + 1;

        try {
            const params = new URLSearchParams();
            params.set("page", nextPage.toString());
            params.set("limit", ITEMS_PER_PAGE.toString());

            const response = await fetch(`/api/wishlist/items?${params.toString()}`);
            const data = await response.json();

            if (data.items && data.items.length > 0) {
                setItems((prev) => {
                    // Dedupe
                    const existingIds = new Set(prev.map((i) => i.id));
                    const newItems = data.items.filter((i: WishlistItem) => !existingIds.has(i.id));
                    return [...prev, ...newItems];
                });
                setPage(nextPage);
                setHasMore(data.items.length === ITEMS_PER_PAGE);
            } else {
                setHasMore(false);
            }
        } catch (error) {
            console.error("Error loading more wishlist items:", error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [page, hasMore, isLoadingMore]);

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

    return (
        <div className="min-h-screen py-6 sm:py-10 bg-gray-50/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header Section */}
                <div className="mb-8 sm:mb-10">
                    <h1 className="text-[clamp(1.25rem,4vw,2.25rem)] font-black font-playfair-custom text-gray-900 tracking-tight leading-none">My Wishlist</h1>
                    <p className="text-gray-500 text-[9px] sm:text-xs font-black uppercase tracking-[0.15em] mt-1.5 sm:mt-2 opacity-60">Save your favorite items for later</p>
                </div>

                {items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 sm:py-20 bg-white rounded-2xl sm:rounded-[2rem] border border-gray-100 shadow-sm">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-neutral-50 rounded-full flex items-center justify-center mb-6 sm:mb-8">
                            <svg
                                className="w-6 h-6 sm:w-8 sm:h-8 text-gray-200"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                                />
                            </svg>
                        </div>
                        <h2 className="text-[clamp(1.5rem,5vw,3rem)] font-black font-playfair-custom text-gray-900 mb-2 leading-tight">Your wishlist is empty</h2>
                        <p className="text-xs sm:text-sm md:text-base text-gray-500 mb-6 sm:mb-8 max-w-md text-center px-4">
                            Explore our collection and add your favorite items to your wishlist to save them for later.
                        </p>
                        <Link
                            href="/products"
                            className="px-6 sm:px-8 py-2.5 sm:py-3 bg-primary text-white font-bold text-base sm:text-lg rounded-lg hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
                        >
                            Start Shopping
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6">
                            {items.map((item) => {
                                console.log(`[Wishlist] Rendering item: ${item.name}`, {
                                    productId: item.productId,
                                    colorId: item.colorId,
                                    image: item.image,
                                    id: item.id
                                });
                                return (
                                    <ProductCard
                                        key={item.id}
                                        product={{
                                            id: item.productId,
                                            name: item.name,
                                            price: item.price,
                                            originalPrice: item.originalPrice,
                                            image: item.image,
                                            slug: item.slug,
                                            inStock: item.inStock,
                                            colorId: item.colorId,
                                            colorName: item.colorName,
                                        }}
                                    />
                                );
                            })}
                        </div>

                        {/* Sentinel for infinite scroll */}
                        <div ref={sentinelRef} className="mt-6 sm:mt-8">
                            {isLoadingMore && (
                                <div className="flex justify-center p-4">
                                    <div className="flex gap-2">
                                        <div className="w-2 h-2 bg-primary/40 rounded-full animate-pulse"></div>
                                        <div className="w-2 h-2 bg-primary/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                        <div className="w-2 h-2 bg-primary/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
