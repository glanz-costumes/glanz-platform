/**
 * Authentication Helpers
 * 
 * Provides type-safe authentication functions for Supabase Auth
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { User, UserMetadata } from "@supabase/supabase-js";
import type { AuthResponse, SignInWithPasswordCredentials } from "@supabase/supabase-js";
import { handleSupabaseError } from "./errors";

/**
 * Sign up a new user with email and password
 * 
 * @param supabase - Supabase client instance
 * @param email - User email
 * @param password - User password
 * @param metadata - Optional user metadata
 * @returns Auth response with user and session
 * 
 * @example
 * ```ts
 * const { data, error } = await signUp(supabase, 'user@example.com', 'password123', {
 *   full_name: 'John Doe'
 * })
 * ```
 */
export async function signUp(
  supabase: SupabaseClient,
  email: string,
  password: string,
  metadata?: UserMetadata
): Promise<AuthResponse> {
  try {
    const response = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    });

    if (response.error) {
      return {
        ...response,
        error: response.error,
      };
    }

    return response;
  } catch (error) {
    return {
      data: { user: null, session: null },
      error: {
        name: "SignUpError",
        message: handleSupabaseError(error),
      },
    } as AuthResponse;
  }
}

/**
 * Sign in with email and password
 * 
 * @param supabase - Supabase client instance
 * @param email - User email
 * @param password - User password
 * @returns Auth response with user and session
 * 
 * @example
 * ```ts
 * const { data, error } = await signIn(supabase, 'user@example.com', 'password123')
 * ```
 */
export async function signIn(
  supabase: SupabaseClient,
  email: string,
  password: string
): Promise<AuthResponse> {
  try {
    const response = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (response.error) {
      // Log error details for debugging
      console.error("Sign in error details:", {
        message: response.error.message,
        status: response.error.status,
        name: response.error.name,
      });
      
      return {
        ...response,
        error: response.error,
      };
    }

    return response;
  } catch (error) {
    console.error("Sign in exception:", error);
    return {
      data: { user: null, session: null },
      error: {
        name: "SignInError",
        message: handleSupabaseError(error),
      },
    } as AuthResponse;
  }
}

/**
 * Sign in with OAuth provider (Google, etc.)
 * 
 * @param supabase - Supabase client instance
 * @param provider - OAuth provider name (e.g., 'google')
 * @param redirectTo - Optional redirect URL after authentication
 * @returns Promise that resolves when OAuth flow is initiated
 * 
 * @example
 * ```ts
 * await signInWithOAuth(supabase, 'google', 'http://localhost:3000/auth/callback')
 * ```
 */
export async function signInWithOAuth(
  supabase: SupabaseClient,
  provider: "google" | "github" | "facebook" | "twitter",
  redirectTo?: string
): Promise<{ data: { url: string; provider: string } | null; error: unknown }> {
  try {
    const defaultRedirect = typeof window !== "undefined" 
      ? `${window.location.origin}/auth/callback`
      : "/auth/callback";
    
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: redirectTo || defaultRedirect,
      },
    });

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
 * Sign in with phone number using OTP
 * 
 * @param supabase - Supabase client instance
 * @param phone - Phone number with country code (e.g., '+1234567890')
 * @returns Promise with OTP sent confirmation
 * 
 * @example
 * ```ts
 * const { data, error } = await signInWithOTP(supabase, '+1234567890')
 * ```
 */
export async function signInWithOTP(
  supabase: SupabaseClient,
  phone: string
): Promise<{ data: { message: string } | null; error: unknown }> {
  try {
    const { data, error } = await supabase.auth.signInWithOtp({
      phone,
    });

    if (error) {
      return {
        data: null,
        error: {
          message: handleSupabaseError(error),
        },
      };
    }

    return {
      data: { message: "OTP sent successfully" },
      error: null,
    };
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
 * Verify OTP code
 * 
 * @param supabase - Supabase client instance
 * @param phone - Phone number
 * @param token - OTP token
 * @returns Auth response with user and session
 * 
 * @example
 * ```ts
 * const { data, error } = await verifyOTP(supabase, '+1234567890', '123456')
 * ```
 */
export async function verifyOTP(
  supabase: SupabaseClient,
  phone: string,
  token: string
): Promise<AuthResponse> {
  try {
    const response = await supabase.auth.verifyOtp({
      phone,
      token,
      type: "sms",
    });

    if (response.error) {
      return {
        ...response,
        error: response.error,
      };
    }

    return response;
  } catch (error) {
    return {
      data: { user: null, session: null },
      error: {
        name: "VerifyOTPError",
        message: handleSupabaseError(error),
      },
    } as AuthResponse;
  }
}

/**
 * Sign out the current user
 * 
 * @param supabase - Supabase client instance
 * @returns Promise that resolves when sign out is complete
 * 
 * @example
 * ```ts
 * const { error } = await signOut(supabase)
 * ```
 */
export async function signOut(
  supabase: SupabaseClient
): Promise<{ error: unknown }> {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) {
      return {
        error: {
          message: handleSupabaseError(error),
        },
      };
    }

    return { error: null };
  } catch (error) {
    return {
      error: {
        message: handleSupabaseError(error),
      },
    };
  }
}

/**
 * Get the current session
 * 
 * @param supabase - Supabase client instance
 * @returns Current session or null
 * 
 * @example
 * ```ts
 * const { data: session } = await getSession(supabase)
 * ```
 */
export async function getSession(
  supabase: SupabaseClient
): Promise<{ data: { session: any } | null; error: unknown }> {
  try {
    const { data, error } = await supabase.auth.getSession();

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
 * Get the current user
 * 
 * @param supabase - Supabase client instance
 * @returns Current user or null
 * 
 * @example
 * ```ts
 * const { data: user } = await getUser(supabase)
 * ```
 */
export async function getUser(
  supabase: SupabaseClient
): Promise<{ data: { user: User | null } | null; error: unknown }> {
  try {
    const { data, error } = await supabase.auth.getUser();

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
 * Update user profile/metadata
 * 
 * @param supabase - Supabase client instance
 * @param updates - User updates object
 * @returns Updated user
 * 
 * @example
 * ```ts
 * const { data, error } = await updateUser(supabase, {
 *   data: { full_name: 'Jane Doe' }
 * })
 * ```
 */
export async function updateUser(
  supabase: SupabaseClient,
  updates: {
    email?: string;
    password?: string;
    data?: UserMetadata;
  }
): Promise<{ data: { user: User | null } | null; error: unknown }> {
  try {
    const { data, error } = await supabase.auth.updateUser(updates);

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
 * Send password reset email
 * 
 * @param supabase - Supabase client instance
 * @param email - User email
 * @returns Promise with success/error
 * 
 * @example
 * ```ts
 * const { error } = await resetPassword(supabase, 'user@example.com')
 * ```
 */
export async function resetPassword(
  supabase: SupabaseClient,
  email: string,
  redirectTo?: string
): Promise<{ error: unknown }> {
  try {
    const defaultRedirect = typeof window !== "undefined"
      ? `${window.location.origin}/auth/reset-password`
      : "/auth/reset-password";
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectTo || defaultRedirect,
    });

    if (error) {
      return {
        error: {
          message: handleSupabaseError(error),
        },
      };
    }

    return { error: null };
  } catch (error) {
    return {
      error: {
        message: handleSupabaseError(error),
      },
    };
  }
}

