/**
 * Vendor Orders Store - Zustand-based order state management
 * Thin layer that delegates business logic to OrdersService
 */

import { create } from "zustand";
import { toast } from "./use-toast-store";
import { OrdersService } from "@/domain/orders";
import type {
    OrderWithRelations,
    OrderFilters,
    OrderUpdateInput,
    OrderStatus,
} from "@/domain/orders";

interface OrdersState {
    // Data
    orders: OrderWithRelations[];
    currentOrder: OrderWithRelations | null;
    loading: boolean;
    error: string | null;

    // Filters
    filters: OrderFilters;

    // Pagination
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };

    // Actions
    fetchOrders: (filters?: Partial<OrderFilters>, page?: number) => Promise<void>;
    fetchOrder: (id: string) => Promise<OrderWithRelations | null>;
    updateOrder: (id: string, updates: OrderUpdateInput) => Promise<OrderWithRelations | null>;
    setFilters: (filters: Partial<OrderFilters>) => void;
    setPage: (page: number) => void;
    clearError: () => void;
    reset: () => void;
}

const ITEMS_PER_PAGE = 20;

const initialFilters: OrderFilters = {
    status: undefined,
    search: undefined,
    dateFrom: undefined,
    dateTo: undefined,
};

const initialPagination = {
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    totalPages: 0,
};

export const useOrdersStore = create<OrdersState>((set, get) => ({
    orders: [],
    currentOrder: null,
    loading: false,
    error: null,
    filters: initialFilters,
    pagination: initialPagination,

    fetchOrders: async (filters?: Partial<OrderFilters>, page?: number) => {
        set({ loading: true, error: null });

        try {
            const currentFilters = { ...get().filters, ...filters };
            const currentPage = page ?? get().pagination.page;

            const response = await OrdersService.fetchOrders({
                ...currentFilters,
                page: currentPage,
                limit: ITEMS_PER_PAGE,
            });

            set({
                orders: response.orders || [],
                filters: currentFilters,
                pagination: response.pagination,
            });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            set({ error: message });
            toast.error(`Failed to load orders: ${message}`);
        } finally {
            set({ loading: false });
        }
    },

    fetchOrder: async (id: string) => {
        set({ loading: true, error: null });

        try {
            const order = await OrdersService.getOrder(id);
            set({ currentOrder: order });
            return order;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            set({ error: message });
            toast.error(`Failed to load order: ${message}`);
            return null;
        } finally {
            set({ loading: false });
        }
    },

    updateOrder: async (id: string, updates: OrderUpdateInput) => {
        const currentOrder = get().currentOrder;
        const currentOrders = get().orders;

        // Optimistic update - update UI immediately
        const optimisticOrder = currentOrder?.id === id 
            ? { ...currentOrder, ...updates } as OrderWithRelations
            : currentOrder;

        const optimisticOrders = currentOrders.map((o) => 
            o.id === id ? { ...o, ...updates } as OrderWithRelations : o
        );

        // Apply optimistic updates immediately
        set({
            currentOrder: optimisticOrder,
            orders: optimisticOrders,
        });

        try {
            // Perform actual update
            const order = await OrdersService.updateOrder(id, updates);

            // Update with server response
            if (get().currentOrder?.id === id) {
                set({ currentOrder: order });
            }

            set((state) => ({
                orders: state.orders.map((o) => (o.id === id ? order : o)),
            }));

            toast.success("Order updated successfully");
            return order;
        } catch (err: unknown) {
            // Rollback optimistic update on error
            set({
                currentOrder: currentOrder,
                orders: currentOrders,
            });

            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error(`Failed to update order: ${message}`);
            return null;
        }
    },

    setFilters: (filters: Partial<OrderFilters>) => {
        set((state) => ({
            filters: { ...state.filters, ...filters },
            pagination: { ...state.pagination, page: 1 },
        }));
        // Fetch will be triggered by useEffect in component after state update
        // This prevents multiple rapid calls when multiple filters change
    },

    setPage: (page: number) => {
        set((state) => ({
            pagination: { ...state.pagination, page },
        }));
        // Fetch will be triggered by useEffect in component after state update
    },

    clearError: () => set({ error: null }),

    reset: () =>
        set({
            orders: [],
            currentOrder: null,
            loading: false,
            error: null,
            filters: initialFilters,
            pagination: initialPagination,
        }),
}));

// Re-export types for backward compatibility
export type {
    OrderWithRelations,
    OrderStatus,
    OrderFilters,
    OrderUpdateInput,
    OrderItem,
    Payment,
    OrderCustomer,
    ShippingAddress,
} from "@/domain/orders";
