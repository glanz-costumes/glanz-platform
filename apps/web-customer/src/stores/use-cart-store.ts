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
    addItem: (item: CartItem) => void;
    removeItem: (id: string) => void;
    updateQuantity: (id: string, delta: number) => void;
    clearCart: () => void;

    // Computed (via function helpers or derived state in component)
    getTotalPrice: () => number;
    getTotalItems: () => number;
}

export const useCartStore = create<CartState>()(
    persist(
        (set, get) => ({
            items: [],

            addItem: (newItem) =>
                set((state) => {
                    const existingItem = state.items.find((item) => item.id === newItem.id);
                    if (existingItem) {
                        return {
                            items: state.items.map((item) =>
                                item.id === newItem.id ? { ...item, quantity: item.quantity + newItem.quantity } : item
                            ),
                        };
                    }
                    return { items: [...state.items, newItem] };
                }),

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
        }),
        {
            name: "glanz-cart-storage",
        }
    )
);
