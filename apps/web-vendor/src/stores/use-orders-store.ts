/**
 * Vendor Orders Store - Zustand-based order state management
 */

import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "./use-toast-store";

// Order status type
export type OrderStatus =
    | "pending"
    | "confirmed"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "returned"
    | "refunded";

// Payment status type
export type PaymentStatus = "pending" | "processing" | "completed" | "failed" | "refunded";

// Payment gateway type
export type PaymentGateway = "razorpay" | "stripe" | "cash_on_delivery";

// Order item interface
export interface OrderItem {
    id: string;
    product_id: string;
    variant_id: string | null;
    product_name: string;
    variant_name: string | null;
    product_image_url: string | null;
    unit_price: number;
    quantity: number;
    total_price: number;
    is_returned: boolean;
    returned_at: string | null;
    return_reason: string | null;
    created_at?: string;
}

// Payment interface
export interface Payment {
    id: string;
    amount: number;
    status: PaymentStatus;
    gateway: PaymentGateway;
    gateway_payment_id?: string | null;
    gateway_order_id?: string | null;
    transaction_id: string | null;
    receipt_url?: string | null;
    failure_reason?: string | null;
    refund_amount?: number;
    refund_reason?: string | null;
    refunded_at?: string | null;
    paid_at: string | null;
    created_at?: string;
}

// Customer interface
export interface OrderCustomer {
    id: string;
    full_name: string | null;
    email: string;
    phone: string | null;
    avatar_url?: string | null;
}

// Shipping address interface
export interface ShippingAddress {
    id: string;
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2: string | null;
    landmark: string | null;
    city: string;
    state: string;
    pincode: string;
    country: string;
}

// Order with relations
export interface OrderWithRelations {
    id: string;
    order_number: string;
    customer_id: string;
    vendor_id: string;
    status: OrderStatus;
    total_amount: number;
    subtotal: number;
    tax_amount: number;
    shipping_amount: number;
    discount_amount: number;
    commission_amount: number;
    shipping_address_id: string | null;
    shipping_address: ShippingAddress | null;
    estimated_delivery_date: string | null;
    shipped_at: string | null;
    delivered_at: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    customer_notes: string | null;
    vendor_notes: string | null;
    admin_notes: string | null;
    created_at: string;
    updated_at: string;
    order_items: OrderItem[];
    payments: Payment[];
    customer: OrderCustomer | null;
    items_count?: number;
}

// Order update input
export interface OrderUpdateInput {
    status?: OrderStatus;
    tracking_number?: string;
    tracking_url?: string;
    estimated_delivery_date?: string;
    vendor_notes?: string;
    shipped_at?: string;
    delivered_at?: string;
}

// Filter state
export interface OrderFilters {
    status: OrderStatus | null;
    search: string;
    dateFrom: string | null;
    dateTo: string | null;
}

// Pagination state
export interface OrderPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

// Store state interface
interface OrdersState {
    // Data
    orders: OrderWithRelations[];
    currentOrder: OrderWithRelations | null;
    loading: boolean;
    error: string | null;

    // Filters
    filters: OrderFilters;

    // Pagination
    pagination: OrderPagination;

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
    status: null,
    search: "",
    dateFrom: null,
    dateTo: null,
};

const initialPagination: OrderPagination = {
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
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired");
            }

            const currentFilters = { ...get().filters, ...filters };
            const currentPage = page ?? get().pagination.page;

            // Build query params
            const params = new URLSearchParams();
            params.set("page", currentPage.toString());
            params.set("limit", ITEMS_PER_PAGE.toString());

            if (currentFilters.status) {
                params.set("status", currentFilters.status);
            }
            if (currentFilters.search.trim()) {
                params.set("search", currentFilters.search.trim());
            }
            if (currentFilters.dateFrom) {
                params.set("date_from", currentFilters.dateFrom);
            }
            if (currentFilters.dateTo) {
                params.set("date_to", currentFilters.dateTo);
            }

            const response = await fetch(`/api/orders?${params.toString()}`, {
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch orders");
            }

            set({
                orders: result.orders || [],
                filters: currentFilters,
                pagination: {
                    page: result.pagination.page,
                    limit: result.pagination.limit,
                    total: result.pagination.total,
                    totalPages: result.pagination.totalPages,
                },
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
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired");
            }

            const response = await fetch(`/api/orders/${id}`, {
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch order");
            }

            set({ currentOrder: result.order });
            return result.order;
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
        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired");
            }

            const response = await fetch(`/api/orders/${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(updates),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to update order");
            }

            // Update current order if it matches
            if (get().currentOrder?.id === id) {
                set({ currentOrder: result.order });
            }

            // Update order in the list
            set((state) => ({
                orders: state.orders.map((order) =>
                    order.id === id ? { ...order, ...result.order } : order
                ),
            }));

            toast.success("Order updated successfully");
            return result.order;
        } catch (err: unknown) {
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
        get().fetchOrders();
    },

    setPage: (page: number) => {
        set((state) => ({
            pagination: { ...state.pagination, page },
        }));
        get().fetchOrders();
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
