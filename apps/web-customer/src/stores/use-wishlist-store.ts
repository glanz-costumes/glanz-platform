import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

export interface WishlistItem {
    id: string; // product_id
    productId: string;
    name: string;
    price: number;
    originalPrice?: number;
    image: string;
    slug: string;
    inStock: boolean;
    synced?: boolean; // True if item is confirmed to be in DB
}

interface WishlistState {
    items: WishlistItem[];

    // Actions
    addItem: (item: WishlistItem) => Promise<void>;
    removeItem: (productId: string) => Promise<void>;
    isInWishlist: (productId: string) => boolean;
    toggleWishlist: (item: WishlistItem) => Promise<void>;
    clearWishlist: () => Promise<void>;
    reset: () => void;

    // DB Sync
    fetchWishlist: () => Promise<void>;
    mergeLocalWithRemote: () => Promise<void>;
}

export const useWishlistStore = create<WishlistState>()(
    persist(
        (set, get) => ({
            items: [],

            addItem: async (newItem) => {
                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();

                if (!user) {
                    toast.error("Please login to add to wishlist");
                    return;
                }

                const MAX_WISHLIST_ITEMS = process.env.MAX_WISHLIST_ITEMS || "30";

                const state = get();
                if (state.items.length >= Number(MAX_WISHLIST_ITEMS)) {
                    toast.error(`Wishlist is full (max ${MAX_WISHLIST_ITEMS} items)`);
                    return;
                }

                if (state.items.some((item) => item.productId === newItem.productId)) return;

                // Optimistic update
                set({ items: [...state.items, { ...newItem, synced: true }] });
                toast.success("Added to wishlist");

                const { error } = await supabase.from("wishlists").insert({
                    user_id: user.id,
                    product_id: newItem.productId,
                });

                if (error) {
                    console.error("Error adding to wishlist DB:", error);
                    // Revert on error
                    set((state) => ({
                        items: state.items.filter((item) => item.productId !== newItem.productId),
                    }));
                    toast.error("Failed to save to wishlist");
                }
            },

            removeItem: async (productId) => {
                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();

                if (!user) {
                    toast.error("Please login to manage wishlist");
                    return;
                }

                const state = get();
                const previousItems = state.items;

                // Optimistic update
                set((state) => ({
                    items: state.items.filter((item) => item.productId !== productId),
                }));
                toast.success("Removed from wishlist");

                const { error } = await supabase
                    .from("wishlists")
                    .delete()
                    .eq("user_id", user.id)
                    .eq("product_id", productId);

                if (error) {
                    console.error("Error removing from wishlist DB:", error);
                    // Revert on error
                    set({ items: previousItems });
                    toast.error("Failed to remove from wishlist");
                }
            },

            isInWishlist: (productId) => {
                return get().items.some((item) => item.productId === productId);
            },

            toggleWishlist: async (item) => {
                const state = get();
                if (state.isInWishlist(item.productId)) {
                    await state.removeItem(item.productId);
                } else {
                    await state.addItem(item);
                }
            },

            clearWishlist: async () => {
                set({ items: [] });
            },

            reset: () => {
                set({ items: [] });
            },

            fetchWishlist: async () => {
                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();

                if (!user) {
                    set({ items: [] });
                    return;
                }

                const { data: wishlistItems, error } = await supabase
                    .from("wishlists")
                    .select("*, product:products(*)")
                    .eq("user_id", user.id);

                if (error || !wishlistItems) return;

                // Transform to local WishlistItem format
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const items: WishlistItem[] = wishlistItems.map((dbItem: any) => ({
                    id: dbItem.product_id,
                    productId: dbItem.product_id,
                    name: dbItem.product.name,
                    price: dbItem.product.base_price,
                    originalPrice: dbItem.product.compare_at_price,
                    image: dbItem.product.primary_image_url || dbItem.product.image_urls?.[0],
                    slug: dbItem.product.slug,
                    inStock: dbItem.product.total_stock > 0,
                    synced: true,
                }));

                set({ items });
            },

            mergeLocalWithRemote: async () => {
                const state = get();
                const localItems = state.items.filter(item => !item.synced);
                
                // Fetch remote items
                await state.fetchWishlist();
                
                if (localItems.length === 0) return;

                const supabase = createBrowserClient();
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const currentRemoteIds = new Set(get().items.map(item => item.productId));

                // Add unsynced local items to DB
                for (const item of localItems) {
                    if (!currentRemoteIds.has(item.productId)) {
                        await supabase.from("wishlists").insert({
                            user_id: user.id,
                            product_id: item.productId,
                        });
                    }
                }

                // Refresh everything
                await state.fetchWishlist();
            },
        }),
        {
            name: "glanz-wishlist-storage",
            // skipHydration removed to allow auto-hydration from local storage matching cart behavior
        }
    )
);
