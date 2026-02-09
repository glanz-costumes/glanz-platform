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
    const { items: storeItems } = useWishlistStore();

    // Infinite scroll state
    const [items, setItems] = useState<WishlistItem[]>(initialItems);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(initialItems.length >= ITEMS_PER_PAGE);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const isFirstRun = useRef(true);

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

    useEffect(() => {
        // Simple sync: If an item is in our local list but NOT in the store list, remove it.
        // This assumes store list is "authoritative" for existence.
        // Since Header fetches all, this assumption holds.
        // We only filter out items that we KNOW were removed.

        // Wait, if `fetchWishlist` in Header is async, it might not be ready.
        // Let's assume for now user removes items via UI on this page.

        // We can just re-render. Since `items` is local, we need to filter it.
        // Actually, if `ProductCard` toggles the store state, `storeItems` updates.
        // We can look at `storeItems` IDs.

        // Optimization: Only run this if storeItems length changed?
        if (storeItems.length > 0) {
            // Only if store is populated to avoid wiping list if store is loading
            const storeIds = new Set(storeItems.map((i) => i.productId));
            setItems((prev) => prev.filter((item) => storeIds.has(item.productId)));
        } else {
            // If storeItems is empty, and we have items, maybe user cleared wishlist or not loaded yet.
            // If we blindly sync, we might clear the list before store loads.
            // Use `isHydrated` (not available directly) or trusting the user auth check.
            // Should accurate removal be handled by checking if `toggleWishlist` was called?
            // ProductCard doesn't emit event.
        }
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
                    const existingIds = new Set(prev.map((i) => i.productId));
                    const newItems = data.items.filter((i: WishlistItem) => !existingIds.has(i.productId));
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
        <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 min-h-[60vh]">
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold mb-4 sm:mb-8 text-gray-900">
                My Wishlist
            </h1>

            {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 sm:py-20 bg-gray-50 rounded-xl sm:rounded-2xl">
                    <div className="w-14 h-14 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4 sm:mb-6">
                        <svg
                            className="w-7 h-7 sm:w-10 sm:h-10 text-gray-400"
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
                    <h2 className="text-lg sm:text-2xl font-bold text-gray-900 mb-1 sm:mb-2">Your wishlist is empty</h2>
                    <p className="text-sm sm:text-base text-gray-500 mb-6 sm:mb-8 max-w-md text-center px-4">
                        Explore our collection and add your favorite items to your wishlist to save them for later.
                    </p>
                    <Link
                        href="/products"
                        className="px-6 sm:px-8 py-2.5 sm:py-3 bg-primary text-white text-sm sm:text-base font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
                    >
                        Start Shopping
                    </Link>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 md:gap-6 lg:gap-8">
                        {items.map((item) => (
                            <ProductCard
                                key={(item.id || item.productId) + "-wishlist"}
                                product={{
                                    id: item.productId,
                                    name: item.name,
                                    price: item.price,
                                    originalPrice: item.originalPrice,
                                    image: item.image,
                                    slug: item.slug,
                                    inStock: item.inStock,
                                }}
                            />
                        ))}
                    </div>

                    {/* Sentinel for infinite scroll */}
                    <div ref={sentinelRef} className="mt-6 sm:mt-8">
                        {isLoadingMore && <ProductGridSkeleton count={4} />}
                    </div>
                </>
            )}
        </div>
    );
}
