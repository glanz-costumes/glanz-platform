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
    categoryId?: string;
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
    getCheckoutTotalMrp: () => number;
    updateCheckoutQuantity: (id: string, delta: number) => void;
    removeCheckoutItem: (id: string) => void;
    isFullCartCheckout: boolean;
    setIsFullCartCheckout: (isFull: boolean) => void;

    isLoading: boolean;
    isInitialized: boolean;
    setInitialized: (val: boolean) => void;
    validateInventory: () => Promise<void>;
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

                // If item already exists, update fields (including image) and quantity
                if (existingItem) {
                    const newQuantity = existingItem.quantity + newItem.quantity;
                    set({
                        items: state.items.map((item) =>
                            item.id === newItem.id 
                                ? { ...item, ...newItem, quantity: newQuantity, synced: !!user } 
                                : item,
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
                    .select(`
                        *, 
                        product:products(
                            *,
                            vendor:vendors(id, store_name, store_slug),
                            product_colors(
                                color_name,
                                product_color_images(image_url, sort_order)
                            )
                        ), 
                        variant:product_variants(*)
                    `)
                    .eq("user_id", user.id);

                if (error || !cartItems) {
                    set({ isLoading: false });
                    return;
                }

                // Transform to local CartItem format
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const items: CartItem[] = (cartItems || []).map((dbItem: any) => {
                    const product = dbItem.product;
                    const variant = dbItem.variant;

                    // If product is missing (deleted or not found), mark as unavailable
                    if (!product || product.is_deleted) {
                        return {
                            id: dbItem.variant_id,
                            productId: dbItem.product_id,
                            variantId: dbItem.variant_id,
                            vendorId: dbItem.vendor_id,
                            vendorName: dbItem.vendor_name || "Unknown Seller",
                            name: dbItem.name || "Unavailable Product",
                            price: dbItem.price || 0,
                            image: "",
                            slug: "",
                            quantity: dbItem.quantity,
                            stock: 0,
                            isAvailable: false,
                            synced: true,
                        };
                    }

                    // Resolve image: 
                    // 1. Variant image_url
                    // 2. Color-specific gallery image
                    // 3. Product primary image
                    // 4. Product first image from URLs
                    // 5. Unsplash fallback
                    let resolvedImage = variant?.image_url;

                    if (!resolvedImage && (variant?.color || variant?.color_details?.color_name) && product.product_colors) {
                        const targetColor = (variant.color || variant.color_details?.color_name || "").toLowerCase();
                        const colorData = product.product_colors.find(
                            (c: any) => c.color_name.toLowerCase() === targetColor
                        );
                        if (colorData?.product_color_images?.length > 0) {
                            resolvedImage = colorData.product_color_images
                                .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))[0]?.image_url;
                        }
                    }

                    if (!resolvedImage) {
                        resolvedImage = product.primary_image_url || product.image_urls?.[0] || "";
                    }

                    const stock = variant
                        ? (variant.stock_quantity ?? variant.inventory_quantity ?? 0)
                        : (product.total_stock ?? 0);

                    return {
                        id: dbItem.variant_id,
                        productId: dbItem.product_id,
                        variantId: dbItem.variant_id,
                        vendorId: product.vendor_id,
                        vendorName: product.vendor?.store_name || dbItem.vendor_name,
                        categoryId: product.category_id,
                        name: product.name,
                        price: variant ? variant.price : product.base_price,
                        originalPrice: variant?.compare_at_price,
                        image: resolvedImage,
                        variant: variant?.name,
                        color: variant?.color,
                        size: variant?.size,
                        material: variant?.material,
                        style: variant?.style,
                        quantity: dbItem.quantity,
                        slug: product.slug,
                        synced: true,
                        stock: stock,
                        // Product must be active and not deleted. 
                        // If variant exists, it's available if either the flag is true OR it has actual stock.
                        isAvailable: product.is_active && !product.is_deleted && (!variant || (variant.is_available && !variant.is_deleted)),
                    };
                });

                set({ items, isLoading: false });
            },

            validateInventory: async () => {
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
                                return { ...item, isAvailable: false };
                            }
                            return { 
                                ...item, 
                                isAvailable: validation.isValid,
                                slug: validation.slug || item.slug 
                            };
                        })
                    }));
                } catch (error) {
                    console.error("Cart validation failed:", error);
                }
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
            getCheckoutTotalMrp: () => {
                return get().checkoutItems.reduce((acc, item) => acc + (item.originalPrice || item.price) * item.quantity, 0);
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
