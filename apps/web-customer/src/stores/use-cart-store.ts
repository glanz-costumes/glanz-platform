import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
    id: string; // Unique ID for cart (typically variantId)
    productId: string;
    variantId: string;
    name: string;
    price: number;
    originalPrice?: number;
    image: string;
    variant?: string; // e.g., "Ocean Blue / M"
    color?: string;
    size?: string;
    quantity: number;
    slug: string; // For linking back to product
}

interface CartState {
    items: CartItem[];

    // Actions
    addItem: (item: CartItem) => boolean; // Returns false if cart is full
    removeItem: (id: string) => void;
    updateQuantity: (id: string, delta: number) => void;
    clearCart: () => void;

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
}

const MAX_CART_ITEMS = 15;

export const useCartStore = create<CartState>()(
    persist(
        (set, get) => ({
            items: [],

            addItem: (newItem) => {
                const state = get();
                const existingItem = state.items.find((item) => item.id === newItem.id);

                // If item already exists, just update quantity
                if (existingItem) {
                    set({
                        items: state.items.map((item) =>
                            item.id === newItem.id ? { ...item, quantity: item.quantity + newItem.quantity } : item
                        ),
                    });
                    return true;
                }

                // Check if adding new item would exceed limit
                if (state.items.length >= MAX_CART_ITEMS) {
                    return false; // Cart is full
                }

                set({ items: [...state.items, newItem] });
                return true;
            },

            removeItem: (id) =>
                set((state) => ({
                    items: state.items.filter((item) => item.id !== id),
                })),

            updateQuantity: (id, delta) =>
                set((state) => ({
                    items: state.items.map((item) => {
                        if (item.id === id) {
                            const newQuantity = Math.max(1, item.quantity + delta);
                            return { ...item, quantity: newQuantity };
                        }
                        return item;
                    }),
                })),

            clearCart: () => set({ items: [] }),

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
            updateCheckoutQuantity: (id, delta) =>
                set((state) => ({
                    checkoutItems: state.checkoutItems.map((item) => {
                        if (item.id === id) {
                            const newQuantity = Math.max(1, item.quantity + delta);
                            return { ...item, quantity: newQuantity };
                        }
                        return item;
                    }),
                })),
            removeCheckoutItem: (id) =>
                set((state) => ({
                    checkoutItems: state.checkoutItems.filter((item) => item.id !== id),
                })),
            isFullCartCheckout: false,
            setIsFullCartCheckout: (isFull) => set({ isFullCartCheckout: isFull }),
        }),
        {
            name: "glanz-cart-storage",
            version: 1,
        }
    )
);
