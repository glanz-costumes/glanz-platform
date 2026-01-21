/**
 * Vendor Products Store - Zustand-based product state management
 * Thin layer that delegates business logic to ProductsService
 */

import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "./use-toast-store";
import { ProductsService } from "@/domain/products";
import type {
    Product,
    CreateProductInput,
    ProductVariant,
    CreateVariantInput,
    Category,
} from "@/domain/products";

interface ProductsState {
    // Data
    products: Product[];
    totalCount: number;
    loading: boolean;
    categories: Category[];

    // Filters
    search: string;
    debouncedSearch: string;
    categoryFilter: string;
    statusFilter: string;
    currentPage: number;

    // Actions
    setSearch: (search: string) => void;
    setDebouncedSearch: (search: string) => void;
    setCategoryFilter: (filter: string) => void;
    setStatusFilter: (filter: string) => void;
    setCurrentPage: (page: number) => void;

    // API
    fetchProducts: () => Promise<void>;
    fetchCategories: () => Promise<void>;
    getProduct: (id: string) => Promise<Product | null>;
    addProduct: (data: CreateProductInput) => Promise<Product>;
    updateProduct: (id: string, data: Partial<Product>) => Promise<Product>;
    deleteProduct: (id: string) => Promise<void>;

    // Variants
    addVariant: (productId: string, data: Partial<ProductVariant>) => Promise<ProductVariant>;
    updateVariant: (productId: string, variantId: string, data: Partial<ProductVariant>) => Promise<ProductVariant>;
    deleteVariant: (productId: string, variantId: string) => Promise<void>;
}

const ITEMS_PER_PAGE = 12;

export const useProductsStore = create<ProductsState>((set, get) => ({
    products: [],
    totalCount: 0,
    loading: false,
    categories: [],

    search: "",
    debouncedSearch: "",
    categoryFilter: "",
    statusFilter: "",
    currentPage: 1,

    setSearch: (search) => set({ search }),

    setDebouncedSearch: (debouncedSearch) => {
        // Only update state, don't fetch here - let component handle debouncing
        if (debouncedSearch !== get().debouncedSearch) {
            set({ debouncedSearch, currentPage: 1 });
        }
    },

    setCategoryFilter: (categoryFilter) => {
        set({ categoryFilter, currentPage: 1 });
        // Fetch will be triggered by useEffect in component after state update
    },

    setStatusFilter: (statusFilter) => {
        set({ statusFilter, currentPage: 1 });
        // Fetch will be triggered by useEffect in component after state update
    },

    setCurrentPage: (currentPage) => {
        set({ currentPage });
        // Fetch will be triggered by useEffect in component after state update
    },

    fetchCategories: async () => {
        try {
            const supabase = createBrowserClient();
            const { data } = await supabase
                .from("categories")
                .select("id, name, slug")
                .eq("is_active", true)
                .eq("is_deleted", false)
                .order("name");
            set({ categories: data || [] });
        } catch (err) {
            console.error("Failed to load categories:", err);
        }
    },

    fetchProducts: async () => {
        const { debouncedSearch, categoryFilter, statusFilter, currentPage } = get();
        set({ loading: true });

        try {
            const response = await ProductsService.fetchProducts({
                search: debouncedSearch.trim() || undefined,
                categoryId: categoryFilter || undefined,
                isActive: statusFilter !== "" ? statusFilter === "true" : undefined,
                page: currentPage,
                limit: ITEMS_PER_PAGE,
            });

            set({
                products: response.products || [],
                totalCount: response.total || 0,
            });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to fetch products:", err);
            toast.error(`Failed to load products: ${message}`);
            set({ products: [], totalCount: 0 });
        } finally {
            set({ loading: false });
        }
    },

    getProduct: async (id: string) => {
        try {
            return await ProductsService.getProduct(id);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to fetch product:", err);
            toast.error(`Failed to load product: ${message}`);
            return null;
        }
    },

    addProduct: async (productData) => {
        try {
            const product = await ProductsService.createProduct(productData);
            await get().fetchProducts();
            toast.success("Product created successfully");
            return product;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to create product:", err);
            toast.error(`Failed to create product: ${message}`);
            throw err;
        }
    },

    updateProduct: async (id: string, updates: Partial<Product>) => {
        try {
            const product = await ProductsService.updateProduct(id, updates);
            set((state) => ({
                products: state.products.map((p) => (p.id === id ? product : p)),
            }));
            toast.success("Product updated successfully");
            return product;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to update product:", err);
            toast.error(`Failed to update product: ${message}`);
            throw err;
        }
    },

    deleteProduct: async (id: string) => {
        try {
            // Optimistically remove from local state
            set((state) => ({
                products: state.products.filter((p) => p.id !== id),
                totalCount: Math.max(0, state.totalCount - 1),
            }));

            await ProductsService.deleteProduct(id);
            await get().fetchProducts();
            toast.success("Product deleted successfully");
        } catch (err: unknown) {
            // Revert on error
            await get().fetchProducts();
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to delete product:", err);
            toast.error(`Failed to delete product: ${message}`);
            throw err;
        }
    },

    addVariant: async (productId: string, variantData: Partial<ProductVariant>) => {
        try {
            const variant = await ProductsService.addVariant(productId, variantData as CreateVariantInput);
            toast.success("Variant added");
            return variant;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error(`Failed to add variant: ${message}`);
            throw err;
        }
    },

    updateVariant: async (productId: string, variantId: string, updates: Partial<ProductVariant>) => {
        try {
            const variant = await ProductsService.updateVariant(productId, variantId, updates);
            toast.success("Variant updated");
            return variant;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error(`Failed to update variant: ${message}`);
            throw err;
        }
    },

    deleteVariant: async (productId: string, variantId: string) => {
        try {
            await ProductsService.deleteVariant(productId, variantId);
            toast.success("Variant deleted");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error(`Failed to delete variant: ${message}`);
            throw err;
        }
    },
}));

// Re-export types for backward compatibility
export type { Product, ProductVariant, CreateProductInput, CreateVariantInput, Category };
