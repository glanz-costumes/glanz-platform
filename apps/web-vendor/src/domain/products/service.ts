/**
 * Products Domain - Business Logic Service
 * Handles all product-related business operations
 */

import { apiRequest } from "@/lib/api/client";
import type {
    Product,
    CreateProductInput,
    ProductFilters,
    ProductListResponse,
    ProductVariant,
    CreateVariantInput,
} from "./types";
import { filterActiveVariants } from "./utils";

const API_BASE = "/api/products";

/**
 * Products Service
 */
export class ProductsService {
    /**
     * Fetch products with filters
     */
    static async fetchProducts(filters: ProductFilters = {}): Promise<ProductListResponse> {
        const params = new URLSearchParams();
        
        if (filters.page) params.set("page", filters.page.toString());
        if (filters.limit) params.set("limit", filters.limit.toString());
        if (filters.search) params.set("search", filters.search);
        if (filters.categoryId) params.set("category_id", filters.categoryId);
        if (filters.isActive !== undefined) params.set("is_active", filters.isActive.toString());
        if (filters.listingMode) params.set("listing_mode", filters.listingMode);
        if (filters.sort) params.set("sort", filters.sort);

        const response = await apiRequest<ProductListResponse>(`${API_BASE}?${params.toString()}`);
        
        // Filter out deleted variants from each product
        return {
            ...response,
            products: response.products.map(filterActiveVariants),
        };
    }

    /**
     * Get single product by ID
     */
    static async getProduct(id: string): Promise<Product | null> {
        try {
            const response = await apiRequest<{ product: Product }>(`${API_BASE}/${id}`);
            return response.product ? filterActiveVariants(response.product) : null;
        } catch (error) {
            console.error("Failed to fetch product:", error);
            return null;
        }
    }

    /**
     * Create new product
     */
    static async createProduct(data: CreateProductInput): Promise<Product> {
        const response = await apiRequest<{ product: Product }>(API_BASE, {
            method: "POST",
            body: JSON.stringify(data),
        });
        return filterActiveVariants(response.product);
    }

    /**
     * Update product
     */
    static async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
        const response = await apiRequest<{ product: Product }>(`${API_BASE}/${id}`, {
            method: "PATCH",
            body: JSON.stringify(updates),
        });
        return filterActiveVariants(response.product);
    }

    /**
     * Delete product (soft delete)
     */
    static async deleteProduct(id: string): Promise<void> {
        await apiRequest(`${API_BASE}/${id}`, {
            method: "DELETE",
        });
    }

    /**
     * Add variant to product
     */
    static async addVariant(productId: string, variantData: CreateVariantInput): Promise<ProductVariant> {
        const response = await apiRequest<{ variant: ProductVariant }>(
            `${API_BASE}/${productId}/variants`,
            {
                method: "POST",
                body: JSON.stringify(variantData),
            }
        );
        return response.variant;
    }

    /**
     * Update variant
     */
    static async updateVariant(
        productId: string,
        variantId: string,
        updates: Partial<ProductVariant>
    ): Promise<ProductVariant> {
        const response = await apiRequest<{ variant: ProductVariant }>(
            `${API_BASE}/${productId}/variants/${variantId}`,
            {
                method: "PATCH",
                body: JSON.stringify(updates),
            }
        );
        return response.variant;
    }

    /**
     * Delete variant
     */
    static async deleteVariant(productId: string, variantId: string): Promise<void> {
        await apiRequest(`${API_BASE}/${productId}/variants/${variantId}`, {
            method: "DELETE",
        });
    }
}
