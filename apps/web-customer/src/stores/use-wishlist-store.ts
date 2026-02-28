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
    colorId?: string;
    colorName?: string;
    inStock: boolean;
    synced?: boolean; // True if item is confirmed to be in DB
}

interface WishlistState {
    items: WishlistItem[];

    // Actions
    addItem: (item: WishlistItem) => Promise<void>;
    removeItem: (productId: string, colorId?: string) => Promise<void>;
    isInWishlist: (productId: string, colorId?: string) => boolean;
    toggleWishlist: (item: WishlistItem) => Promise<void>;
    clearWishlist: () => Promise<void>;
    reset: () => void;

    // DB Sync
    fetchWishlist: () => Promise<void>;
    mergeLocalWithRemote: () => Promise<void>;
    validateWishlist: () => Promise<void>;
}

export const useWishlistStore = create<WishlistState>()(
    persist(
        (set, get) => ({
            items: [],

            addItem: async (newItem) => {
                const supabase = createBrowserClient();
                const { data: authData } = await supabase.auth.getUser();
                const user = authData?.user;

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

                if (state.items.some((item) => item.productId === newItem.productId && item.colorId === newItem.colorId)) return;

                // Optimistic update
                set({ items: [...state.items, { ...newItem, id: `${newItem.productId}-${newItem.colorId || "default"}`, synced: true }] });
                toast.success("Added to wishlist");

                const { error } = await supabase.from("wishlists").insert({
                    user_id: user.id,
                    product_id: newItem.productId,
                    product_color_id: newItem.colorId,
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

            removeItem: async (productId: string, colorId?: string) => {
                const supabase = createBrowserClient();
                const { data: authData } = await supabase.auth.getUser();
                const user = authData?.user;

                if (!user) {
                    toast.error("Please login to manage wishlist");
                    return;
                }

                const state = get();
                const previousItems = state.items;

                // Optimistic update
                set((state) => ({
                    items: state.items.filter((item) => !(item.productId === productId && item.colorId === colorId)),
                }));
                toast.success("Removed from wishlist");

                const deleteQuery = supabase
                    .from("wishlists")
                    .delete()
                    .eq("user_id", user.id)
                    .eq("product_id", productId);
                
                if (colorId) {
                    deleteQuery.eq("product_color_id", colorId);
                } else {
                    deleteQuery.is("product_color_id", null);
                }

                const { error } = await deleteQuery;

                if (error) {
                    console.error("Error removing from wishlist DB:", error);
                    // Revert on error
                    set({ items: previousItems });
                    toast.error("Failed to remove from wishlist");
                }
            },

            isInWishlist: (productId: string, colorId?: string) => {
                return get().items.some((item) => item.productId === productId && item.colorId === colorId);
            },

            toggleWishlist: async (item) => {
                const state = get();
                if (state.isInWishlist(item.productId, item.colorId)) {
                    await state.removeItem(item.productId, item.colorId);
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
                    .select(`
                        *,
                        product:products(
                            *,
                            product_colors(
                                id,
                                color_name,
                                product_color_images(image_url, sort_order)
                            )
                        )
                    `)
                    .eq("user_id", user.id);

                if (error || !wishlistItems) return;

                // Transform to local WishlistItem format with proper image resolution
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const items: WishlistItem[] = (wishlistItems || []).map((dbItem: any) => {
                    const product = dbItem.product;
                    const colorId = dbItem.product_color_id;
                    
                    if (!product || product.is_deleted) {
                        return {
                            id: `${dbItem.product_id}-${colorId || "default"}`,
                            productId: dbItem.product_id,
                            name: "Unavailable Product",
                            price: 0,
                            image: "",
                            slug: "",
                            colorId: colorId || undefined,
                            inStock: false,
                            synced: true,
                        };
                    }

                    // Resolve image: color-specific > any color fallback > primary > first image_url
                    const currentColor = colorId && product.product_colors
                        ? product.product_colors.find((c: any) => c.id === colorId)
                        : null;
                    
                    const firstColorWithImage = !currentColor && product.product_colors
                        ? product.product_colors.find((c: any) => c.product_color_images && c.product_color_images.length > 0)
                        : null;

                    const resolvedImage = currentColor?.product_color_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.image_url ||
                                         firstColorWithImage?.product_color_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.image_url ||
                                         product.primary_image_url || 
                                         product.image_urls?.[0] || 
                                         "";
                    
                    const colorName = colorId && product.product_colors
                        ? product.product_colors.find((c: any) => c.id === colorId)?.color_name
                        : undefined;

                    return {
                        id: `${dbItem.product_id}-${colorId || "default"}`,
                        productId: dbItem.product_id,
                        name: product.name,
                        price: product.base_price,
                        originalPrice: product.compare_at_price,
                        image: resolvedImage,
                        slug: product.slug,
                        colorId: colorId || undefined,
                        colorName: colorName,
                        inStock: product.total_stock > 0 && !product.is_deleted && product.is_active,
                        synced: true,
                    };
                });

                set({ items });
            },

            validateWishlist: async () => {
                const state = get();
                if (state.items.length === 0) return;

                const productIds = Array.from(new Set(state.items.map(i => i.productId)));
                
                try {
                    const response = await fetch("/api/products/validate", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ ids: productIds }),
                    });

                    if (!response.ok) throw new Error("Validation failed");

                    const { products: validationMap } = await response.json();
                    
                    set(state => ({
                        items: state.items.map(item => {
                            const validation = validationMap[item.productId];
                            if (!validation) {
                                return { ...item, inStock: false };
                            }
                            return { 
                                ...item, 
                                inStock: validation.isValid,
                                slug: validation.slug || item.slug 
                            };
                        })
                    }));
                } catch (error) {
                    console.error("Wishlist validation failed:", error);
                }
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

                const currentRemoteIds = new Set(get().items.map(item => `${item.productId}-${item.colorId}`));

                // Add unsynced local items to DB
                for (const item of localItems) {
                    if (!currentRemoteIds.has(`${item.productId}-${item.colorId}`)) {
                        await supabase.from("wishlists").insert({
                            user_id: user.id,
                            product_id: item.productId,
                            product_color_id: item.colorId,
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
