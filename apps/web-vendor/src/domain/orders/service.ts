/**
 * Orders Domain - Business Logic Service
 * Handles all order-related business operations
 */

import { apiRequest } from "@/lib/api/client";
import type { OrderWithRelations, OrderFilters, OrderListResponse, OrderUpdateInput } from "./types";

const API_BASE = "/api/orders";

export interface CreateOrderInput {
    customerEmail: string;
    customerPhone: string;
    customerName?: string;
    items: Array<{
        product_id: string;
        variant_id?: string;
        quantity: number;
        unit_price: number;
    }>;
    shippingAddress: {
        full_name: string;
        phone: string;
        address_line1: string;
        address_line2?: string;
        landmark?: string;
        city: string;
        state: string;
        pincode: string;
        country?: string;
    };
    shippingAmount?: number;
    taxAmount?: number;
    discountAmount?: number;
    customerNotes?: string;
    vendorNotes?: string;
    paymentGateway?: "razorpay" | "stripe" | "cash_on_delivery";
}

/**
 * Orders Service
 */
export class OrdersService {
    /**
     * Fetch orders with filters
     */
    static async fetchOrders(filters: OrderFilters = {}): Promise<OrderListResponse> {
        const params = new URLSearchParams();

        if (filters.page) params.set("page", filters.page.toString());
        if (filters.limit) params.set("limit", filters.limit.toString());
        if (filters.status) params.set("status", filters.status);
        if (filters.search) params.set("search", filters.search);
        if (filters.dateFrom) params.set("date_from", filters.dateFrom);
        if (filters.dateTo) params.set("date_to", filters.dateTo);
        if (filters.sortBy) params.set("sort_by", filters.sortBy);
        if (filters.sortOrder) params.set("sort_order", filters.sortOrder);

        return apiRequest<OrderListResponse>(`${API_BASE}?${params.toString()}`);
    }

    /**
     * Get single order by ID
     */
    static async getOrder(id: string): Promise<OrderWithRelations | null> {
        try {
            const response = await apiRequest<{ order: OrderWithRelations }>(`${API_BASE}/${id}`);
            return response.order || null;
        } catch (error) {
            console.error("Failed to fetch order:", error);
            return null;
        }
    }

    /**
     * Create a new order
     */
    static async createOrder(input: CreateOrderInput): Promise<OrderWithRelations> {
        const response = await apiRequest<{ order: OrderWithRelations; success: boolean }>(API_BASE, {
            method: "POST",
            body: JSON.stringify(input),
        });
        return response.order;
    }

    /**
     * Update order
     * Supports status updates, tracking information, courier details, and notes
     */
    static async updateOrder(id: string, updates: OrderUpdateInput): Promise<OrderWithRelations> {
        const response = await apiRequest<{ order: OrderWithRelations; success: boolean }>(`${API_BASE}/${id}`, {
            method: "PATCH",
            body: JSON.stringify(updates),
        });
        return response.order;
    }

    /**
     * Fetch order stats for the vendor (total orders, pending, revenue, commission, revenue after commission)
     */
    static async fetchOrderStats(params?: { dateFrom?: string; dateTo?: string }): Promise<OrderStats> {
        const search = new URLSearchParams();
        if (params?.dateFrom) search.set("date_from", params.dateFrom);
        if (params?.dateTo) search.set("date_to", params.dateTo);
        const q = search.toString();
        return apiRequest<OrderStats>(`${API_BASE}/stats${q ? `?${q}` : ""}`);
    }
}

export interface OrderStats {
    totalOrders: number;
    pendingOrders: number;
    totalRevenue: number;
    totalCommission: number;
    revenueAfterCommission: number;
    availableStatuses: string[];
}
