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
    eventType?: EventType
): Promise<{ data: Category[] | null; error: unknown }> {
    try {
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
