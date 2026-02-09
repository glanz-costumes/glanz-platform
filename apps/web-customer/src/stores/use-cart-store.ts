import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

export interface CartItem {
    id: string; // Unique ID for cart (typically variantId)
    productId: string;
    variantId: string;
    vendorId?: string;
    vendorName?: string;
    name: string;
    price: number;
    originalPrice?: number;
    image: string;
    variant?: string; // e.g., "Ocean Blue / M"
    color?: string;
    size?: string;
    material?: string;
    style?: string;
    quantity: number;
    slug: string; // For linking back to product
    synced?: boolean; // True if item is confirmed to be in DB
    stock: number;
    isAvailable: boolean;
}

interface CartState {
    items: CartItem[];

    // Actions
    addItem: (item: CartItem) => Promise<boolean>; // Returns false if cart is full
    removeItem: (id: string) => Promise<void>;
    updateQuantity: (id: string, delta: number) => Promise<void>;
    clearCart: () => Promise<void>;
    reset: () => void;

    // DB Sync
    fetchCart: () => Promise<void>;
    mergeLocalWithRemote: () => Promise<void>;

    // Computed (via function helpers or derived state in component)
    getTotalPrice: () => number;
    getTotalItems: () => number;
    canAddMore: () => boolean;

    // Checkout
    checkoutItems: CartItem[];
    setCheckoutItems: (items: CartItem[]) => void;
    getCheckoutTotalPrice: () => number;
    updateCheckoutQuantity: (id: string, delta: number) => void;
    removeCheckoutItem: (id: string) => void;
    isFullCartCheckout: boolean;
    setIsFullCartCheckout: (isFull: boolean) => void;

    isLoading: boolean;
    isInitialized: boolean;
    setInitialized: (val: boolean) => void;
}

const MAX_CART_ITEMS = parseInt(process.env.MAX_CART_ITEMS || "15");

export const useCartStore = create<CartState>()(
    persist(
        (set, get) => ({
            items: [],

            addItem: async (newItem) => {
                const state = get();
                const existingItem = state.items.find((item) => item.id === newItem.id);
                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();

                // If item already exists, just update quantity
                if (existingItem) {
                    const newQuantity = existingItem.quantity + newItem.quantity;
                    set({
                        items: state.items.map((item) =>
                            item.id === newItem.id ? { ...item, quantity: newQuantity, synced: !!user } : item,
                        ),
                    });

                    if (user) {
                        await supabase
                            .from("cart_items")
                            .update({ quantity: newQuantity })
                            .eq("user_id", user.id)
                            .eq("variant_id", newItem.variantId);
                    }
                    return true;
                }

                // Check if adding new item would exceed limit
                if (state.items.length >= MAX_CART_ITEMS) {
                    return false; // Cart is full
                }

                set({ items: [...state.items, { ...newItem, synced: !!user }] });

                if (user) {
                    await supabase.from("cart_items").insert({
                        user_id: user.id,
                        product_id: newItem.productId,
                        variant_id: newItem.variantId,
                        quantity: newItem.quantity,
                    });
                }

                return true;
            },

            removeItem: async (id) => {
                const state = get();
                const itemToRemove = state.items.find((item) => item.id === id);
                set((state) => ({
                    items: state.items.filter((item) => item.id !== id),
                }));

                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();
                if (user && itemToRemove) {
                    await supabase
                        .from("cart_items")
                        .delete()
                        .eq("user_id", user.id)
                        .eq("variant_id", itemToRemove.variantId || itemToRemove.id);
                }
            },

            updateQuantity: async (id, delta) => {
                const state = get();
                const item = state.items.find((i) => i.id === id);
                if (!item) return;

                let newQuantity = item.quantity + delta;

                // Validate lower bound
                if (newQuantity < 1) newQuantity = 1;

                // Validate upper bound (stock)
                // Use default 0 if stock is missing to be safe (prevent infinite add)
                const maxStock = item.stock ?? 0;
                if (delta > 0 && newQuantity > maxStock) {
                    toast.error(`Only ${maxStock} items available in stock`);
                    return; // Do not update
                }

                set((state) => ({
                    items: state.items.map((item) => {
                        if (item.id === id) {
                            return { ...item, quantity: newQuantity };
                        }
                        return item;
                    }),
                }));

                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();
                if (user) {
                    await supabase
                        .from("cart_items")
                        .update({ quantity: newQuantity })
                        .eq("user_id", user.id)
                        .eq("variant_id", item.variantId || item.id);
                }
            },

            clearCart: async () => {
                set({ items: [] });
                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();
                if (user) {
                    await supabase.from("cart_items").delete().eq("user_id", user.id);
                }
            },

            reset: () => {
                set({ items: [] });
            },

            fetchCart: async () => {
                set({ isLoading: true });
                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();
                if (!user) {
                    set({ isLoading: false });
                    return;
                }

                const { data: cartItems, error } = await supabase
                    .from("cart_items")
                    .select("*, product:products(*), variant:product_variants(*)")
                    .eq("user_id", user.id);

                if (error || !cartItems) {
                    set({ isLoading: false });
                    return;
                }

                // Transform to local CartItem format
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const items: CartItem[] = cartItems.map((dbItem: any) => ({
                    id: dbItem.variant_id,
                    productId: dbItem.product_id,
                    variantId: dbItem.variant_id,
                    name: dbItem.product.name,
                    price: dbItem.variant ? dbItem.variant.price : dbItem.product.base_price,
                    originalPrice: dbItem.variant?.compare_at_price,
                    image: dbItem.variant?.image_url || dbItem.product.primary_image_url || dbItem.product.image_urls?.[0],
                    variant: dbItem.variant?.name,
                    color: dbItem.variant?.color,
                    size: dbItem.variant?.size,
                    material: dbItem.variant?.material,
                    style: dbItem.variant?.style,
                    quantity: dbItem.quantity,
                    slug: dbItem.product.slug,
                    synced: true,
                    stock: dbItem.variant
                        ? (dbItem.variant.stock_quantity ?? dbItem.variant.inventory_quantity)
                        : dbItem.product.total_stock,
                    // Product must be active. If variant exists, it must be available.
                    isAvailable: dbItem.product.is_active && (!dbItem.variant || dbItem.variant.is_available),
                }));

                set({ items, isLoading: false });
            },

            mergeLocalWithRemote: async () => {
                const state = get();
                const localItems = state.items.filter((i) => !i.synced);
                const supabase = createBrowserClient();
                const {
                    data: { user },
                } = await supabase.auth.getUser();

                if (!user) return;

                // Push all local items to DB (upsert-ish)
                for (const item of localItems) {
                    // Check if exists
                    const { data: existing } = await supabase
                        .from("cart_items")
                        .select("*")
                        .eq("user_id", user.id)
                        .eq("variant_id", item.variantId)
                        .single();

                    if (existing) {
                        // Update quantity? Or keep max? Let's add them
                        const newQty = existing.quantity + item.quantity;
                        await supabase.from("cart_items").update({ quantity: newQty }).eq("id", existing.id);
                    } else {
                        await supabase.from("cart_items").insert({
                            user_id: user.id,
                            product_id: item.productId,
                            variant_id: item.variantId,
                            quantity: item.quantity,
                        });
                    }
                }

                // After merge, re-fetch authoritative source
                get().fetchCart();
            },

            getTotalPrice: () => {
                return get().items.reduce((acc, item) => acc + item.price * item.quantity, 0);
            },

            getTotalItems: () => {
                return get().items.reduce((acc, item) => acc + item.quantity, 0);
            },

            canAddMore: () => {
                return get().items.length < MAX_CART_ITEMS;
            },

            // Checkout Logic
            checkoutItems: [],
            setCheckoutItems: (items) => set({ checkoutItems: items }),
            getCheckoutTotalPrice: () => {
                return get().checkoutItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
            },
            updateCheckoutQuantity: (id, delta) => {
                const state = get();
                const item = state.checkoutItems.find((i) => i.id === id);
                if (!item) return;

                const newQuantity = Math.max(1, item.quantity + delta);

                // Validate upper bound (stock)
                // Use default 0 if stock is missing to be safe (prevent infinite add)
                const maxStock = item.stock ?? 0;

                if (delta > 0 && newQuantity > maxStock) {
                    toast.error(`Only ${maxStock} items available in stock`);
                    return; // Do not update
                }

                set((state) => ({
                    checkoutItems: state.checkoutItems.map((item) => {
                        if (item.id === id) {
                            return { ...item, quantity: newQuantity };
                        }
                        return item;
                    }),
                }));
            },
            removeCheckoutItem: (id) =>
                set((state) => ({
                    checkoutItems: state.checkoutItems.filter((item) => item.id !== id),
                })),
            isFullCartCheckout: false,
            setIsFullCartCheckout: (isFull) => set({ isFullCartCheckout: isFull }),

            isLoading: false,
            isInitialized: false,
            setInitialized: (val) => set({ isInitialized: val }),
        }),
        {
            name: "glanz-cart-storage",
            version: 1,
            partialize: (state) => ({
                items: state.items,
                checkoutItems: state.checkoutItems,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setInitialized(true);
            },
        },
    ),
);
