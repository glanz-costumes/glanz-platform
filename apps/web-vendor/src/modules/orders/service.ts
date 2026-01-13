/**
 * Orders Module - Business Logic Service
 * Handles all order-related business operations
 */

import { apiRequest } from "@/lib/api/client";
import type { OrderWithRelations, OrderFilters, OrderListResponse, OrderUpdateInput } from "./types";

const API_BASE = "/api/orders";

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
}
