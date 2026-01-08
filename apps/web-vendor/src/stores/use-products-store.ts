/**
 * Vendor Products Store - Zustand-based product state management
 */

import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "./use-toast-store";

export interface ProductVariant {
    id: string;
    product_id: string;
    sku: string | null;
    name: string | null;
    size: string | null;
    color: string | null;
    style: string | null;
    material: string | null;
    price: number;
    compare_at_price: number | null;
    stock_quantity: number;
    is_available: boolean;
    is_deleted: boolean;
    image_url: string | null;
    created_at: string;
    updated_at: string;
}

export interface Category {
    id: string;
    name: string;
    slug: string;
}

export interface Product {
    id: string;
    vendor_id: string;
    category_id: string | null;
    name: string;
    slug: string;
    description: string | null;
    short_description: string | null;
    base_price: number;
    compare_at_price: number | null;
    primary_image_url: string | null;
    image_urls: string[];
    gender: string[];
    age_group: string[];
    theme: string[];
    tags: string[];
    track_inventory: boolean;
    total_stock: number;
    low_stock_threshold: number;
    is_active: boolean;
    is_deleted: boolean;
    is_featured: boolean;
    featured_until: string | null;
    meta_title: string | null;
    meta_description: string | null;
    view_count: number;
    order_count: number;
    rating_average: number;
    rating_count: number;
    created_at: string;
    updated_at: string;
    category?: Category | null;
    variants?: ProductVariant[];
}

// Input type for creating products - variants don't have id, product_id, timestamps
export interface CreateVariantInput {
    sku?: string | null;
    name?: string | null;
    size?: string | null;
    color?: string | null;
    style?: string | null;
    material?: string | null;
    price: number;
    compare_at_price?: number | null;
    stock_quantity?: number;
    is_available?: boolean;
    image_url?: string | null;
}

export interface CreateProductInput extends Omit<Partial<Product>, "variants"> {
    variants?: CreateVariantInput[];
}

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
        if (debouncedSearch !== get().debouncedSearch) {
            set({ debouncedSearch, currentPage: 1 });
            get().fetchProducts();
        }
    },

    setCategoryFilter: (categoryFilter) => {
        set({ categoryFilter, currentPage: 1 });
        get().fetchProducts();
    },

    setStatusFilter: (statusFilter) => {
        set({ statusFilter, currentPage: 1 });
        get().fetchProducts();
    },

    setCurrentPage: (currentPage) => {
        set({ currentPage });
        get().fetchProducts();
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
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired. Please sign in again.");
            }

            const params = new URLSearchParams();
            params.set("page", currentPage.toString());
            params.set("limit", ITEMS_PER_PAGE.toString());

            if (debouncedSearch.trim()) {
                params.set("search", debouncedSearch.trim());
            }
            if (categoryFilter) {
                params.set("category_id", categoryFilter);
            }
            if (statusFilter !== "") {
                params.set("is_active", statusFilter);
            }

            const response = await fetch(`/api/products?${params.toString()}`, {
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            const result = await response.json();

            if (!response.ok) {
                const errorMsg = result.error || "Failed to fetch products";
                const details = result.details ? `: ${result.details}` : "";
                console.error("Products fetch error:", errorMsg, details);
                throw new Error(errorMsg);
            }

            set({
                products: result.products || [],
                totalCount: result.total || 0,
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
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired. Please sign in again.");
            }

            const response = await fetch(`/api/products/${id}`, {
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            const result = await response.json();

            if (!response.ok) {
                const errorMsg = result.error || "Failed to fetch product";
                console.error("Get product error:", errorMsg, result.details || "");
                throw new Error(errorMsg);
            }

            if (!result.product) {
                console.error("Product not found in response");
                return null;
            }

            return result.product;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to fetch product:", err);
            toast.error(`Failed to load product: ${message}`);
            return null;
        }
    },

    addProduct: async (productData) => {
        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired. Please sign in again.");
            }

            const response = await fetch("/api/products", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(productData),
            });

            const result = await response.json();

            if (!response.ok) {
                const errorMsg = result.error || "Failed to create product";
                const details = result.details ? `: ${result.details}` : "";
                console.error("Create product error:", errorMsg, details);
                throw new Error(errorMsg);
            }

            if (!result.product) {
                throw new Error("Product created but no data returned");
            }

            // Refresh products list
            await get().fetchProducts();

            toast.success("Product created successfully");
            return result.product;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to create product:", err);
            toast.error(`Failed to create product: ${message}`);
            throw err;
        }
    },

    updateProduct: async (id: string, updates: Partial<Product>) => {
        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired. Please sign in again.");
            }

            const response = await fetch(`/api/products/${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(updates),
            });

            const result = await response.json();

            if (!response.ok) {
                const errorMsg = result.error || "Failed to update product";
                const details = result.details ? `: ${result.details}` : "";
                console.error("Update product error:", errorMsg, details);
                throw new Error(errorMsg);
            }

            if (!result.product) {
                throw new Error("Product updated but no data returned");
            }

            // Update local state
            set((state) => ({
                products: state.products.map((p) => (p.id === id ? result.product : p)),
            }));

            toast.success("Product updated successfully");
            return result.product;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to update product:", err);
            toast.error(`Failed to update product: ${message}`);
            throw err;
        }
    },

    deleteProduct: async (id: string) => {
        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired. Please sign in again.");
            }

            // Optimistically remove from local state immediately
            set((state) => ({
                products: state.products.filter((p) => p.id !== id),
                totalCount: Math.max(0, state.totalCount - 1),
            }));

            const response = await fetch(`/api/products/${id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            if (!response.ok) {
                // Revert optimistic update on error
                await get().fetchProducts();
                const result = await response.json();
                const errorMsg = result.error || "Failed to delete product";
                console.error("Delete product error:", errorMsg);
                throw new Error(errorMsg);
            }

            // Refresh products list to ensure consistency
            await get().fetchProducts();

            toast.success("Product deleted successfully");
        } catch (err: unknown) {
            // Ensure we have the latest data on error
            await get().fetchProducts();
            const message = err instanceof Error ? err.message : "Unknown error";
            console.error("Failed to delete product:", err);
            toast.error(`Failed to delete product: ${message}`);
            throw err;
        }
    },

    addVariant: async (productId: string, variantData: Partial<ProductVariant>) => {
        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired");
            }

            const response = await fetch(`/api/products/${productId}/variants`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(variantData),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to create variant");
            }

            toast.success("Variant added");
            return result.variant;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error(`Failed to add variant: ${message}`);
            throw err;
        }
    },

    updateVariant: async (productId: string, variantId: string, updates: Partial<ProductVariant>) => {
        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired");
            }

            const response = await fetch(`/api/products/${productId}/variants/${variantId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(updates),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to update variant");
            }

            toast.success("Variant updated");
            return result.variant;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error(`Failed to update variant: ${message}`);
            throw err;
        }
    },

    deleteVariant: async (productId: string, variantId: string) => {
        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                throw new Error("Session expired");
            }

            const response = await fetch(`/api/products/${productId}/variants/${variantId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.error || "Failed to delete variant");
            }

            toast.success("Variant deleted");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error(`Failed to delete variant: ${message}`);
            throw err;
        }
    },
}));
