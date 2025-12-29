/**
 * Error Handling Utilities
 * 
 * Provides utilities for handling and formatting Supabase errors
 */

import type { PostgrestError } from "@supabase/supabase-js";

/**
 * Check if an error is a Supabase PostgrestError
 */
export function isSupabaseError(error: unknown): error is PostgrestError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    "message" in error &&
    "details" in error
  );
}

/**
 * Check if an error is a Supabase Auth error
 */
export function isAuthError(error: unknown): boolean {
  if (!isSupabaseError(error)) return false;
  return error.code?.startsWith("PGRST") || error.message.includes("auth");
}

/**
 * Format Supabase error into a user-friendly message
 */
export function formatSupabaseError(error: unknown): string {
  if (isSupabaseError(error)) {
    // Handle common error codes
    switch (error.code) {
      case "PGRST116":
        return "No rows found matching your query.";
      case "23505":
        return "This record already exists.";
      case "23503":
        return "Referenced record does not exist.";
      case "42501":
        return "You don't have permission to perform this action.";
      case "PGRST301":
        return "Multiple rows returned when only one was expected.";
      default:
        return error.message || "An error occurred.";
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred.";
}

/**
 * Handle Supabase error and return formatted message
 * 
 * @param error - The error to handle
 * @returns Formatted error message
 * 
 * @example
 * ```ts
 * try {
 *   await supabase.from('users').select('*')
 * } catch (error) {
 *   const message = handleSupabaseError(error)
 *   console.error(message)
 * }
 * ```
 */
export function handleSupabaseError(error: unknown): string {
  return formatSupabaseError(error);
}

/**
 * Extract error details for debugging
 */
export function getErrorDetails(error: unknown): {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
} {
  if (isSupabaseError(error)) {
    return {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
    };
  }

  return {
    message: "Unknown error",
  };
}

