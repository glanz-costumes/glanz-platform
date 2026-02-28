/**
 * TanStack Query hooks for Products
 * Provides optimized data fetching with caching and prefetching
 */

import * as React from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { toast } from "@/stores/use-toast-store";
import { ProductsService } from "@/domain/products";
import type { ProductFilters, CreateProductInput, Product, ProductVariant, CreateVariantInput } from "@/domain/products";

const ITEMS_PER_PAGE = 12;

/**
 * Query keys factory for products
 */
export const productKeys = {
    all: ["products"] as const,
    lists: () => [...productKeys.all, "list"] as const,
    list: (filters: ProductFilters) => [...productKeys.lists(), filters] as const,
    details: () => [...productKeys.all, "detail"] as const,
    detail: (id: string) => [...productKeys.details(), id] as const,
    categories: () => [...productKeys.all, "categories"] as const,
};

/**
 * Fetch products with filters
 */
export function useProductsQuery(filters: ProductFilters = {}) {
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return useQuery({
        queryKey: productKeys.list(filters),
        queryFn: async () => {
            if (!vendorId) {
                throw new Error("Vendor ID not available");
            }
            return await ProductsService.fetchProducts({
                ...filters,
                page: filters.page || 1,
                limit: filters.limit || ITEMS_PER_PAGE,
            });
        },
        enabled: !!vendorId,
        staleTime: 2 * 60 * 1000, // Keep list stable for 2 minutes to prevent over-fetching
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchOnMount: false,
        placeholderData: (previousData) => previousData,
    });
}

/**
 * Prefetch next page for instant pagination
 */
export function usePrefetchProductsNextPage() {
    const queryClient = useQueryClient();
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return React.useCallback(
        (filters: ProductFilters) => {
            if (!vendorId) return;
            const page = filters.page || 1;
            const limit = filters.limit || ITEMS_PER_PAGE;
            queryClient.prefetchQuery({
                queryKey: productKeys.list({ ...filters, page: page + 1 }),
                queryFn: () =>
                    ProductsService.fetchProducts({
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
 * Fetch single product
 */
export function useProductQuery(productId: string) {
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return useQuery({
        queryKey: productKeys.detail(productId),
        queryFn: async () => {
            if (!vendorId) {
                throw new Error("Vendor ID not available");
            }
            return await ProductsService.getProduct(productId);
        },
        enabled: !!vendorId && !!productId,
        staleTime: 2 * 60 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchOnMount: false,
    });
}

/**
 * Prefetch product for instant navigation
 */
export function usePrefetchProduct() {
    const queryClient = useQueryClient();
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return React.useCallback(
        (productId: string) => {
            if (!vendorId || !productId) return;
            queryClient.prefetchQuery({
                queryKey: productKeys.detail(productId),
                queryFn: () => ProductsService.getProduct(productId),
                staleTime: 5 * 60 * 1000,
            });
        },
        [queryClient, vendorId]
    );
}

/**
 * Fetch categories
 */
export function useCategoriesQuery() {
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return useQuery({
        queryKey: productKeys.categories(),
        queryFn: async () => {
            // Categories don't require vendor ID - they're global
            const { createBrowserClient } = await import("@glanz/supabase-client");
            const supabase = createBrowserClient();
            const { data } = await supabase
                .from("categories")
                .select("id, name, slug")
                .eq("is_active", true)
                .eq("is_deleted", false)
                .order("name");
            return data || [];
        },
        enabled: !!vendorId,
        staleTime: 5 * 60 * 1000, // 5 minutes (categories don't change often)
        gcTime: 10 * 60 * 1000, // 10 minutes
    });
}

/**
 * Create product mutation
 */
export function useCreateProductMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: CreateProductInput) => {
            return await ProductsService.createProduct(data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: productKeys.lists() });
            queryClient.resetQueries({ queryKey: productKeys.lists() });
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to create product");
        },
    });
}

/**
 * Update product mutation
 */
export function useUpdateProductMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id, updates }: { id: string; updates: Partial<Product> }) => {
            return await ProductsService.updateProduct(id, updates);
        },
        onSuccess: (updatedProduct, variables) => {
            queryClient.invalidateQueries({ queryKey: productKeys.lists() });
            queryClient.resetQueries({ queryKey: productKeys.lists() });
            queryClient.setQueryData(productKeys.detail(variables.id), updatedProduct);
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to update product");
        },
    });
}

/**
 * Delete product mutation
 */
export function useDeleteProductMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (id: string) => {
            return await ProductsService.deleteProduct(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: productKeys.all });
            queryClient.resetQueries({ queryKey: productKeys.all });
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to delete product");
        },
    });
}

/**
 * Update variant mutation
 */
export function useUpdateVariantMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ productId, variantId, updates }: { productId: string; variantId: string; updates: Partial<ProductVariant> }) => {
            return await ProductsService.updateVariant(productId, variantId, updates);
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: productKeys.lists() });
            queryClient.invalidateQueries({ queryKey: productKeys.detail(variables.productId) });
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to update variant stock");
        },
    });
}

/**
 * Prefetch products query (for sidebar hover)
 */
export function usePrefetchProducts() {
    const queryClient = useQueryClient();
    const vendorId = useVendorIdStore((state) => state.vendorId);

    return React.useCallback(
        (filters: ProductFilters = {}) => {
            if (!vendorId) return;
            queryClient.prefetchQuery({
                queryKey: productKeys.list(filters),
                queryFn: async () => {
                    return await ProductsService.fetchProducts({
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
