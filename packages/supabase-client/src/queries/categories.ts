/**
 * Category Query Helpers
 *
 * Type-safe query helpers for category operations
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, EventType } from "@glanz/contracts";
import { handleSupabaseError } from "../errors";

/**
 * Get all categories, optionally filtered by parent
 *
 * @param supabase - Supabase client instance
 * @param parentId - Optional parent category ID (for subcategories)
 * @param eventType - Optional event type filter
 * @returns Array of categories
 *
 * @example
 * ```ts
 * const { data: categories, error } = await getCategories(supabase)
 * const { data: subcategories } = await getCategories(supabase, parentId)
 * ```
 */
export async function getCategories(
    supabase: SupabaseClient,
    parentId?: string | null,
    eventType?: EventType,
    limit?: number,
    offset?: number,
    sortBy: "name" | "product_count" = "name"
): Promise<{ data: Category[] | null; error: unknown }> {
    try {
        // If sorting by product count, we need to fetch all active categories with count
        // and sort in memory, then slice for pagination
        if (sortBy === "product_count") {
            const { data, error } = await supabase
                .from("categories")
                .select("*, products(count)")
                .eq("is_active", true)
                .eq("is_deleted", false);

            if (error) {
                return {
                    data: null,
                    error: {
                        message: handleSupabaseError(error),
                    },
                };
            }

            if (!data) {
                return { data: [], error: null };
            }

            // Sort by product count descending
            const sortedCategories = data.sort((a, b) => {
                const countA = a.products?.[0]?.count || 0;
                const countB = b.products?.[0]?.count || 0;
                return countB - countA;
            });

            // Apply filtering if needed (parentId, eventType)
            let filtered = sortedCategories;
            // if (parentId !== undefined) {
            //     // Check undefined specifically as null is valid
            //     filtered = filtered.filter((c) => (parentId === null ? c.parent_id === null : c.parent_id === parentId));
            // }
            // if (eventType) {
            //     filtered = filtered.filter((c) => c.event_type === eventType);
            // }

            // Apply pagination
            const start = offset || 0;
            const end = limit ? start + limit : undefined;
            const sliced = filtered.slice(start, end);

            // Strip products count to match Category type
            const result = sliced.map(({ products, ...category }) => category as Category);

            return { data: result, error: null };
        }

        // Default: Sort by name (Database side pagination)
        let query = supabase
            .from("categories")
            .select("*")
            .eq("is_deleted", false)
            .eq("is_active", true)
            .order("name", { ascending: true });

        if (parentId === null || parentId === undefined) {
            query = query.is("parent_id", null);
        } else {
            query = query.eq("parent_id", parentId);
        }

        if (eventType) {
            query = query.eq("event_type", eventType);
        }

        if (limit) {
            query = query.limit(limit);
        }

        if (offset) {
            query = query.range(offset, offset + (limit || 10) - 1);
        }

        const { data, error } = await query;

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
 * Get category by slug
 *
 * @param supabase - Supabase client instance
 * @param slug - Category slug
 * @returns Category or null
 *
 * @example
 * ```ts
 * const { data: category } = await getCategoryBySlug(supabase, 'wedding-dresses')
 * ```
 */
export async function getCategoryBySlug(
    supabase: SupabaseClient,
    slug: string
): Promise<{ data: Category | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("categories")
            .select("*")
            .eq("slug", slug)
            .eq("is_deleted", false)
            .eq("is_active", true)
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
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get category by ID
 *
 * @param supabase - Supabase client instance
 * @param id - Category ID
 * @returns Category or null
 *
 * @example
 * ```ts
 * const { data: category } = await getCategoryById(supabase, 'category-id')
 * ```
 */
export async function getCategoryById(
    supabase: SupabaseClient,
    id: string
): Promise<{ data: Category | null; error: unknown }> {
    try {
        const { data, error } = await supabase.from("categories").select("*").eq("id", id).eq("is_deleted", false).single();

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
 * Get full category tree (all categories with hierarchy)
 *
 * @param supabase - Supabase client instance
 * @returns Array of root categories with nested subcategories
 *
 * @example
 * ```ts
 * const { data: categoryTree } = await getCategoryTree(supabase)
 * ```
 */
export async function getCategoryTree(supabase: SupabaseClient): Promise<{ data: Category[] | null; error: unknown }> {
    try {
        // Get all active categories
        const { data: allCategories, error } = await supabase
            .from("categories")
            .select("*")
            .eq("is_active", true)
            .eq("is_deleted", false)
            .order("name", { ascending: true });

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        if (!allCategories) {
            return { data: [], error: null };
        }

        // Build tree structure (root categories only, subcategories handled by parent_id)
        const rootCategories = allCategories.filter((cat) => !cat.parent_id);

        return { data: rootCategories, error: null };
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
 * Get categories by event type
 *
 * @param supabase - Supabase client instance
 * @param eventType - Event type filter
 * @returns Array of categories
 *
 * @example
 * ```ts
 * const { data: weddingCategories } = await getCategoriesByEventType(supabase, EventType.WEDDING)
 * ```
 */
export async function getCategoriesByEventType(
    supabase: SupabaseClient,
    eventType: EventType
): Promise<{ data: Category[] | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("categories")
            .select("*")
            .eq("event_type", eventType)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .order("name", { ascending: true });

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
 * Get top categories sorted by product count
 *
 * @param supabase - Supabase client instance
 * @param limit - Number of categories to return (default: 6)
 * @returns Array of categories sorted by product count
 */
export async function getTopCategories(
    supabase: SupabaseClient,
    limit: number = 6
): Promise<{ data: Category[] | null; error: unknown }> {
    try {
        // Fetch parent-level categories only, with product counts
        const { data, error } = await supabase
            .from("categories")
            .select("*, products(count)")
            .eq("is_active", true)
            .eq("is_deleted", false)
            .is("parent_id", null);

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        if (!data) {
            return { data: [], error: null };
        }

        // Map counts and filter out empty categories
        const categoriesWithCounts = data
            .map((cat: any) => {
                const productCount = cat.products?.[0]?.count || 0;
                return { ...cat, product_count: productCount };
            })
            .filter((cat) => cat.product_count > 0);

        // Sort by product count descending
        const sortedCategories = categoriesWithCounts.sort((a, b) => b.product_count - a.product_count);

        // Return top N
        const topCategories = sortedCategories
            .slice(0, limit)
            .map(({ products, product_count, ...category }) => category as Category);

        return { data: topCategories, error: null };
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
 * Get subcategories of a parent category
 *
 * @param supabase - Supabase client instance
 * @param parentId - Parent category ID
 * @returns Array of child categories
 */
export async function getSubcategories(
    supabase: SupabaseClient,
    parentId: string
): Promise<{ data: Category[] | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("categories")
            .select("*")
            .eq("parent_id", parentId)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .order("name", { ascending: true });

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
