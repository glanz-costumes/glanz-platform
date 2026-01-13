/**
 * Products Domain Hook
 * Business logic for fetching and managing products
 */

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { ProductsService } from "../service";
import type { Product, CreateProductInput, ProductFilters, ProductVariant, CreateVariantInput } from "../types";

interface UseProductsReturn {
    products: Product[];
    loading: boolean;
    error: string | null;
    total: number;
    totalPages: number;
    fetchProducts: (filters: ProductFilters) => Promise<void>;
    getProduct: (id: string) => Promise<Product | null>;
    createProduct: (data: CreateProductInput) => Promise<Product | null>;
    updateProduct: (id: string, updates: Partial<Product>) => Promise<Product | null>;
    deleteProduct: (id: string) => Promise<boolean>;
    addVariant: (productId: string, variantData: CreateVariantInput) => Promise<ProductVariant | null>;
    updateVariant: (productId: string, variantId: string, updates: Partial<ProductVariant>) => Promise<ProductVariant | null>;
    deleteVariant: (productId: string, variantId: string) => Promise<boolean>;
}

/**
 * Custom hook for products management
 */
export function useProducts(): UseProductsReturn {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    const fetchProducts = useCallback(async (filters: ProductFilters) => {
        try {
            setLoading(true);
            setError(null);
            const response = await ProductsService.fetchProducts(filters);
            setProducts(response.products);
            setTotal(response.total);
            setTotalPages(response.totalPages);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch products";
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    const getProduct = useCallback(async (id: string): Promise<Product | null> => {
        try {
            return await ProductsService.getProduct(id);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch product";
            toast.error(message);
            return null;
        }
    }, []);

    const createProduct = useCallback(async (data: CreateProductInput): Promise<Product | null> => {
        try {
            const product = await ProductsService.createProduct(data);
            toast.success("Product created successfully");
            return product;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to create product";
            toast.error(message);
            return null;
        }
    }, []);

    const updateProduct = useCallback(async (id: string, updates: Partial<Product>): Promise<Product | null> => {
        try {
            const product = await ProductsService.updateProduct(id, updates);
            setProducts((prev) => prev.map((p) => (p.id === id ? product : p)));
            toast.success("Product updated successfully");
            return product;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to update product";
            toast.error(message);
            return null;
        }
    }, []);

    const deleteProduct = useCallback(async (id: string): Promise<boolean> => {
        try {
            await ProductsService.deleteProduct(id);
            setProducts((prev) => prev.filter((p) => p.id !== id));
            setTotal((prev) => Math.max(0, prev - 1));
            toast.success("Product deleted successfully");
            return true;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to delete product";
            toast.error(message);
            return false;
        }
    }, []);

    const addVariant = useCallback(async (productId: string, variantData: CreateVariantInput): Promise<ProductVariant | null> => {
        try {
            const variant = await ProductsService.addVariant(productId, variantData);
            toast.success("Variant added successfully");
            return variant;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to add variant";
            toast.error(message);
            return null;
        }
    }, []);

    const updateVariant = useCallback(async (productId: string, variantId: string, updates: Partial<ProductVariant>): Promise<ProductVariant | null> => {
        try {
            const variant = await ProductsService.updateVariant(productId, variantId, updates);
            toast.success("Variant updated successfully");
            return variant;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to update variant";
            toast.error(message);
            return null;
        }
    }, []);

    const deleteVariant = useCallback(async (productId: string, variantId: string): Promise<boolean> => {
        try {
            await ProductsService.deleteVariant(productId, variantId);
            toast.success("Variant deleted successfully");
            return true;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to delete variant";
            toast.error(message);
            return false;
        }
    }, []);

    return {
        products,
        loading,
        error,
        total,
        totalPages,
        fetchProducts,
        getProduct,
        createProduct,
        updateProduct,
        deleteProduct,
        addVariant,
        updateVariant,
        deleteVariant,
    };
}
