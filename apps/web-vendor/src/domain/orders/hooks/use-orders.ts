/**
 * Orders Domain Hook
 * Business logic for fetching and managing orders
 */

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { OrdersService } from "../service";
import type { OrderWithRelations, OrderFilters, OrderUpdateInput } from "../types";

interface UseOrdersReturn {
    orders: OrderWithRelations[];
    currentOrder: OrderWithRelations | null;
    loading: boolean;
    error: string | null;
    total: number;
    totalPages: number;
    fetchOrders: (filters: OrderFilters) => Promise<void>;
    getOrder: (id: string) => Promise<OrderWithRelations | null>;
    updateOrder: (id: string, updates: OrderUpdateInput) => Promise<OrderWithRelations | null>;
}

/**
 * Custom hook for orders management
 */
export function useOrders(): UseOrdersReturn {
    const [orders, setOrders] = useState<OrderWithRelations[]>([]);
    const [currentOrder, setCurrentOrder] = useState<OrderWithRelations | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    const fetchOrders = useCallback(async (filters: OrderFilters) => {
        try {
            setLoading(true);
            setError(null);
            const response = await OrdersService.fetchOrders(filters);
            setOrders(response.orders);
            setTotal(response.pagination.total);
            setTotalPages(response.pagination.totalPages);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch orders";
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    const getOrder = useCallback(async (id: string): Promise<OrderWithRelations | null> => {
        try {
            setLoading(true);
            setError(null);
            const order = await OrdersService.getOrder(id);
            setCurrentOrder(order);
            return order;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch order";
            setError(message);
            toast.error(message);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    const updateOrder = useCallback(async (id: string, updates: OrderUpdateInput): Promise<OrderWithRelations | null> => {
        try {
            const order = await OrdersService.updateOrder(id, updates);
            
            // Update current order if it matches
            if (currentOrder?.id === id) {
                setCurrentOrder(order);
            }
            
            // Update order in the list
            setOrders((prev) => prev.map((o) => (o.id === id ? order : o)));
            
            toast.success("Order updated successfully");
            return order;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to update order";
            toast.error(message);
            return null;
        }
    }, [currentOrder]);

    return {
        orders,
        currentOrder,
        loading,
        error,
        total,
        totalPages,
        fetchOrders,
        getOrder,
        updateOrder,
    };
}
