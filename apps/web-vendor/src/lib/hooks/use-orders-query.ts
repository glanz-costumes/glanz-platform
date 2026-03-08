/**
 * TanStack Query hooks for Orders
 * Provides optimized data fetching with caching and prefetching
 */

import * as React from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { OrdersService, type OrderStats } from "@/domain/orders";
import type { OrderFilters, OrderUpdateInput, OrderWithRelations } from "@/domain/orders";

const ITEMS_PER_PAGE = 20;

/**
 * Query keys factory for orders
 */
export const orderKeys = {
    all: ["orders"] as const,
    lists: () => [...orderKeys.all, "list"] as const,
    list: (filters: OrderFilters) => [...orderKeys.lists(), filters] as const,
    details: () => [...orderKeys.all, "detail"] as const,
    detail: (id: string) => [...orderKeys.details(), id] as const,
    stats: (params?: { dateFrom?: string; dateTo?: string }) => [...orderKeys.all, "stats", params ?? {}] as const,
};

/**
 * Fetch order stats (total orders, pending, revenue, commission, revenue after commission)
 */
export function useOrdersStatsQuery(params?: { dateFrom?: string; dateTo?: string }) {
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return useQuery({
        queryKey: orderKeys.stats(params),
        queryFn: () => OrdersService.fetchOrderStats(params),
        enabled: !!vendorId,
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
    });
}

/**
 * Fetch orders with filters
 */
export function useOrdersQuery(filters: OrderFilters = {}) {
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return useQuery({
        queryKey: orderKeys.list(filters),
        queryFn: async () => {
            if (!vendorId) {
                throw new Error("Vendor ID not available");
            }
            return await OrdersService.fetchOrders({
                ...filters,
                page: filters.page || 1,
                limit: filters.limit || ITEMS_PER_PAGE,
            });
        },
        enabled: !!vendorId, // Only run when vendorId is available
        staleTime: 2 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        placeholderData: (previousData) => previousData,
    });
}

/**
 * Prefetch next page for instant pagination
 */
export function usePrefetchOrdersNextPage() {
    const queryClient = useQueryClient();
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return React.useCallback(
        (filters: OrderFilters) => {
            if (!vendorId) return;
            const page = filters.page ?? 1;
            const limit = filters.limit ?? ITEMS_PER_PAGE;
            queryClient.prefetchQuery({
                queryKey: orderKeys.list({ ...filters, page: page + 1 }),
                queryFn: () =>
                    OrdersService.fetchOrders({
                        ...filters,
                        page: page + 1,
                        limit,
                    }),
                staleTime: 2 * 60 * 1000,
            });
        },
        [queryClient, vendorId]
    );
}

/**
 * Fetch single order
 */
export function useOrderQuery(orderId: string) {
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return useQuery({
        queryKey: orderKeys.detail(orderId),
        queryFn: async () => {
            if (!vendorId) {
                throw new Error("Vendor ID not available");
            }
            return await OrdersService.getOrder(orderId);
        },
        enabled: !!vendorId && !!orderId,
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
    });
}

/**
 * Update order mutation
 */
export function useUpdateOrderMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id, updates }: { id: string; updates: OrderUpdateInput }) => {
            return await OrdersService.updateOrder(id, updates);
        },
        onSuccess: (updatedOrder, variables) => {
            // Update the detail query cache immediately
            queryClient.setQueryData(orderKeys.detail(variables.id), updatedOrder);
            
            // Invalidate and refetch all order lists to reflect the update
            queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
            
            // Invalidate stats to reflect updated counts
            queryClient.invalidateQueries({ queryKey: [...orderKeys.all, "stats"] });
            
            // Also update any existing list queries optimistically
            queryClient.setQueriesData(
                { queryKey: orderKeys.lists(), exact: false },
                (oldData: any) => {
                    if (!oldData?.orders) return oldData;
                    return {
                        ...oldData,
                        orders: oldData.orders.map((o: OrderWithRelations) =>
                            o.id === variables.id ? updatedOrder : o
                        ),
                    };
                }
            );
        },
    });
}

/**
 * Prefetch orders query (for sidebar hover)
 */
export function usePrefetchOrders() {
    const queryClient = useQueryClient();
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return React.useCallback(
        (filters: OrderFilters = {}) => {
            if (!vendorId) return;
            queryClient.prefetchQuery({
                queryKey: orderKeys.list(filters),
                queryFn: async () => {
                    return await OrdersService.fetchOrders({
                        ...filters,
                        page: 1,
                        limit: ITEMS_PER_PAGE,
                    });
                },
                staleTime: 60 * 1000,
            });
        },
        [queryClient, vendorId]
    );
}

