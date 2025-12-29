/**
 * Vendor Query Helpers
 * 
 * Type-safe query helpers for vendor operations
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Vendor, Product, VendorStatus } from "@glanz/contracts";
import { handleSupabaseError } from "../errors";

/**
 * Get vendors with optional filters
 * 
 * @param supabase - Supabase client instance
 * @param filters - Vendor filters
 * @param limit - Maximum number of results
 * @param offset - Pagination offset
 * @returns Array of vendors
 * 
 * @example
 * ```ts
 * const { data: vendors } = await getVendors(supabase, { status: VendorStatus.ACTIVE })
 * ```
 */
export async function getVendors(
  supabase: SupabaseClient,
  filters: {
    status?: VendorStatus;
    subscriptionPlan?: string;
    city?: string;
    state?: string;
  } = {},
  limit = 20,
  offset = 0
): Promise<{ data: Vendor[] | null; error: unknown }> {
  try {
    let query = supabase
      .from("vendors")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.subscriptionPlan) {
      query = query.eq("subscription_plan", filters.subscriptionPlan);
    }

    if (filters.city) {
      query = query.eq("city", filters.city);
    }

    if (filters.state) {
      query = query.eq("state", filters.state);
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
 * Get vendor by ID
 * 
 * @param supabase - Supabase client instance
 * @param id - Vendor ID
 * @returns Vendor or null
 * 
 * @example
 * ```ts
 * const { data: vendor } = await getVendorById(supabase, 'vendor-id')
 * ```
 */
export async function getVendorById(
  supabase: SupabaseClient,
  id: string
): Promise<{ data: Vendor | null; error: unknown }> {
  try {
    const { data, error } = await supabase
      .from("vendors")
      .select("*")
      .eq("id", id)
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
 * Get vendor by slug
 * 
 * @param supabase - Supabase client instance
 * @param slug - Vendor store slug
 * @returns Vendor or null
 * 
 * @example
 * ```ts
 * const { data: vendor } = await getVendorBySlug(supabase, 'my-store')
 * ```
 */
export async function getVendorBySlug(
  supabase: SupabaseClient,
  slug: string
): Promise<{ data: Vendor | null; error: unknown }> {
  try {
    const { data, error } = await supabase
      .from("vendors")
      .select("*")
      .eq("store_slug", slug)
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
 * Get vendor by user ID
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @returns Vendor or null
 * 
 * @example
 * ```ts
 * const { data: vendor } = await getVendorByUserId(supabase, 'user-id')
 * ```
 */
export async function getVendorByUserId(
  supabase: SupabaseClient,
  userId: string
): Promise<{ data: Vendor | null; error: unknown }> {
  try {
    const { data, error } = await supabase
      .from("vendors")
      .select("*")
      .eq("user_id", userId)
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
 * Get vendor's products
 * 
 * @param supabase - Supabase client instance
 * @param vendorId - Vendor ID
 * @param limit - Maximum number of results
 * @param offset - Pagination offset
 * @returns Array of products
 * 
 * @example
 * ```ts
 * const { data: products } = await getVendorProducts(supabase, 'vendor-id', 20, 0)
 * ```
 */
export async function getVendorProducts(
  supabase: SupabaseClient,
  vendorId: string,
  limit = 20,
  offset = 0
): Promise<{ data: Product[] | null; error: unknown }> {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("vendor_id", vendorId)
      .eq("is_active", true)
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

