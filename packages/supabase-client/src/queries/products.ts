/**
 * Product Query Helpers
 *
 * Type-safe query helpers for product operations
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Product, EventType } from "@glanz/contracts";
import { handleSupabaseError } from "../errors";

/**
 * Product filters interface
 */
export interface ProductFilters {
    categoryId?: string;
    categorySlug?: string; // Filter by category slug (resolved to ID internally)
    vendorId?: string;
    eventType?: EventType;
    gender?: string[];
    ageGroup?: string[];
    minPrice?: number;
    maxPrice?: number;
    isActive?: boolean;
    isFeatured?: boolean;
    search?: string;
}

/**
 * Get products with optional filters
 *
 * @param supabase - Supabase client instance
 * @param filters - Product filters
 * @param limit - Maximum number of results (default: 20)
 * @param offset - Pagination offset (default: 0)
 * @returns Array of products
 *
 * @example
 * ```ts
 * const { data: products } = await getProducts(supabase, { categoryId: 'cat-123' })
 * ```
 */
export async function getProducts(
    supabase: SupabaseClient,
    filters: ProductFilters = {},
    limit = 20,
    offset = 0,
    sortBy: "newest" | "price_asc" | "price_desc" | "popularity" = "newest"
): Promise<{ data: Product[] | null; error: unknown; count?: number }> {
    try {
        let query = supabase
            .from("products")
            .select("*, categories(id, name, slug)", { count: "exact" })
            .eq("is_active", filters.isActive ?? true)
            .eq("is_deleted", false);

        // Apply sorting
        switch (sortBy) {
            case "price_asc":
                query = query.order("base_price", { ascending: true });
                break;
            case "price_desc":
                query = query.order("base_price", { ascending: false });
                break;
            case "popularity":
                // TODO: Implement popularity sort when we have views/sales data
                // For now, fallback to newest
                query = query.order("created_at", { ascending: false });
                break;
            case "newest":
            default:
                query = query.order("created_at", { ascending: false });
                break;
        }

        // Apply pagination
        query = query.range(offset, offset + limit - 1);

        // Resolve categorySlug to categoryId if provided
        let resolvedCategoryId = filters.categoryId;
        if (filters.categorySlug && !resolvedCategoryId) {
            const { data: catData } = await supabase
                .from("categories")
                .select("id")
                .eq("slug", filters.categorySlug)
                .single();
            if (catData) {
                resolvedCategoryId = catData.id;
            }
        }

        if (resolvedCategoryId) {
            query = query.eq("category_id", resolvedCategoryId);
        }

        if (filters.vendorId) {
            query = query.eq("vendor_id", filters.vendorId);
        }

        if (filters.isFeatured !== undefined) {
            query = query.eq("is_featured", filters.isFeatured);
        }

        if (filters.minPrice !== undefined) {
            query = query.gte("base_price", filters.minPrice);
        }

        if (filters.maxPrice !== undefined) {
            query = query.lte("base_price", filters.maxPrice);
        }

        if (filters.gender && filters.gender.length > 0) {
            query = query.contains("gender", filters.gender);
        }

        if (filters.ageGroup && filters.ageGroup.length > 0) {
            query = query.contains("age_group", filters.ageGroup);
        }

        if (filters.search) {
            query = query.or(
                `name.ilike.%${filters.search}%,description.ilike.%${filters.search}%,tags.cs.{${filters.search}}`
            );
        }

        const { data, error, count } = await query;

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null, count: count || undefined };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get product by ID
 *
 * @param supabase - Supabase client instance
 * @param id - Product ID
 * @returns Product or null
 *
 * @example
 * ```ts
 * const { data: product } = await getProductById(supabase, 'product-id')
 * ```
 */
export async function getProductById(
    supabase: SupabaseClient,
    id: string
): Promise<{ data: Product | null; error: unknown }> {
    try {
        const { data, error } = await supabase.from("products").select("*").eq("id", id).eq("is_active", true).eq("is_deleted", false).single();

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get product by slug
 *
 * @param supabase - Supabase client instance
 * @param slug - Product slug
 * @returns Product or null
 *
 * @example
 * ```ts
 * const { data: product } = await getProductBySlug(supabase, 'wedding-dress-123')
 * ```
 */
export async function getProductBySlug(
    supabase: SupabaseClient,
    slug: string
): Promise<{ data: Product | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("products")
            .select(`
                *,
                categories(id, name, slug),
                product_colors(id, color_name, color_slug, is_active, product_color_images(id, image_url, sort_order)),
                product_sizes(id, size_name, sort_order)
            `)
            .eq("slug", slug)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .filter("product_colors.is_deleted", "eq", false)
            .filter("product_colors.product_color_images.is_deleted", "eq", false)
            .single();

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        console.error("Unexpected error in getProductBySlug:", error);
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get products by category
 *
 * @param supabase - Supabase client instance
 * @param categoryId - Category ID
 * @param limit - Maximum number of results
 * @param offset - Pagination offset
 * @returns Array of products
 *
 * @example
 * ```ts
 * const { data: products } = await getProductsByCategory(supabase, 'cat-123', 10, 0)
 * ```
 */
export async function getProductsByCategory(
    supabase: SupabaseClient,
    categoryId: string,
    limit = 20,
    offset = 0
): Promise<{ data: Product[] | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("category_id", categoryId)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .order("created_at", { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Search products by query string
 *
 * @param supabase - Supabase client instance
 * @param query - Search query
 * @param limit - Maximum number of results
 * @param offset - Pagination offset
 * @returns Array of products
 *
 * @example
 * ```ts
 * const { data: products } = await searchProducts(supabase, 'wedding dress', 20, 0)
 * ```
 */
export async function searchProducts(
    supabase: SupabaseClient,
    query: string,
    limit = 20,
    offset = 0
): Promise<{ data: Product[] | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("products")
            .select("*")
            .or(`name.ilike.%${query}%,description.ilike.%${query}%,tags.cs.{${query}}`)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .order("created_at", { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get featured products
 *
 * @param supabase - Supabase client instance
 * @param limit - Maximum number of results
 * @returns Array of featured products
 *
 * @example
 * ```ts
 * const { data: featured } = await getFeaturedProducts(supabase, 10)
 * ```
 */
export async function getFeaturedProducts(
    supabase: SupabaseClient,
    limit = 10
): Promise<{ data: Product[] | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("is_featured", true)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .order("created_at", { ascending: false })
            .limit(limit);

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get product variants
 *
 * @param supabase - Supabase client instance
 * @param productId - Product ID
 * @returns Array of product variants
 *
 * @example
 * ```ts
 * const { data: variants } = await getProductVariants(supabase, 'product-id')
 * ```
 */
export async function getProductVariants(
    supabase: SupabaseClient,
    productId: string
): Promise<{ data: any[] | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("product_variants")
            .select(`
                *,
                color_details:product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                size_details:product_sizes(id, size_name)
            `)
            .eq("product_id", productId)
            .or("is_deleted.is.null,is_deleted.eq.false")
            .filter("color_details.is_deleted", "eq", false)
            .filter("color_details.product_color_images.is_deleted", "eq", false)
            .order("price", { ascending: true });

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}
