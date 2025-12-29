/**
 * User Query Helpers
 * 
 * Type-safe query helpers for user operations
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { User, Address } from "@glanz/contracts";
import { handleSupabaseError } from "../errors";

/**
 * Get user profile by ID
 * 
 * Note: This queries the users table, not auth.users
 * The users table contains extended profile information
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @returns User profile or null
 * 
 * @example
 * ```ts
 * const { data: user } = await getUserProfile(supabase, 'user-id')
 * ```
 */
export async function getUserProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<{ data: User | null; error: unknown }> {
  try {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", userId)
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
 * Update user profile
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @param updates - User profile updates
 * @returns Updated user profile
 * 
 * @example
 * ```ts
 * const { data: user } = await updateUserProfile(supabase, 'user-id', {
 *   full_name: 'John Doe',
 *   phone: '+1234567890'
 * })
 * ```
 */
export async function updateUserProfile(
  supabase: SupabaseClient,
  userId: string,
  updates: Partial<Omit<User, "id" | "created_at" | "updated_at">>
): Promise<{ data: User | null; error: unknown }> {
  try {
    const { data, error } = await supabase
      .from("users")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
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
 * Get user addresses
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @returns Array of addresses
 * 
 * @example
 * ```ts
 * const { data: addresses } = await getUserAddresses(supabase, 'user-id')
 * ```
 */
export async function getUserAddresses(
  supabase: SupabaseClient,
  userId: string
): Promise<{ data: Address[] | null; error: unknown }> {
  try {
    const { data, error } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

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
 * Get user address by ID
 * 
 * @param supabase - Supabase client instance
 * @param addressId - Address ID
 * @param userId - User ID (for security check)
 * @returns Address or null
 * 
 * @example
 * ```ts
 * const { data: address } = await getUserAddressById(supabase, 'address-id', 'user-id')
 * ```
 */
export async function getUserAddressById(
  supabase: SupabaseClient,
  addressId: string,
  userId: string
): Promise<{ data: Address | null; error: unknown }> {
  try {
    const { data, error } = await supabase
      .from("addresses")
      .select("*")
      .eq("id", addressId)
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

