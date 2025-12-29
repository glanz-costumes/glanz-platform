/**
 * Supabase Client Initialization
 * 
 * Provides both browser and server-side Supabase client factories
 * for Next.js App Router compatibility.
 */

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createBrowserClient as createSSRBrowserClient } from "@supabase/ssr";
import { createServerClient as createSSRServerClient } from "@supabase/ssr";
// Database type - will be generated from Supabase schema
// For now, using a generic type that matches our table structure
type Database = Record<string, any>;
import type { SupabaseClient } from "@supabase/supabase-js";
// Type for Next.js cookies (compatible with both versions)
type NextCookies = {
  getAll(): Array<{ name: string; value: string }>;
  set(name: string, value: string, options?: {
    path?: string;
    maxAge?: number;
    domain?: string;
    sameSite?: "lax" | "strict" | "none";
    secure?: boolean;
  }): void;
};

/**
 * Get Supabase URL from environment variables
 */
function getSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL environment variable. " +
      "Please set it in your .env.local file."
    );
  }
  return url;
}

/**
 * Get Supabase anon key from environment variables
 */
function getSupabaseAnonKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable. " +
      "Please set it in your .env.local file."
    );
  }
  return key;
}

/**
 * Create a Supabase client for browser/client components
 * 
 * Uses NEXT_PUBLIC_* environment variables and manages
 * session storage in cookies automatically.
 * 
 * @example
 * ```ts
 * 'use client'
 * import { createBrowserClient } from '@glanz/supabase-client'
 * 
 * const supabase = createBrowserClient()
 * ```
 */
export function createBrowserClient(): SupabaseClient<Database> {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();

  return createSSRBrowserClient<Database>(url, key, {
    cookies: {
      getAll() {
        return document.cookie.split(";").map((cookie) => {
          const [name, ...rest] = cookie.split("=");
          return { name: name.trim(), value: rest.join("=") };
        });
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: {
        path?: string;
        maxAge?: number;
        domain?: string;
        sameSite?: "lax" | "strict" | "none";
        secure?: boolean;
      } }>) {
        cookiesToSet.forEach(({ name, value, options }) => {
          document.cookie = `${name}=${value}; path=${options?.path || "/"}; ${
            options?.maxAge ? `max-age=${options.maxAge};` : ""
          } ${options?.domain ? `domain=${options.domain};` : ""} ${
            options?.sameSite ? `sameSite=${options.sameSite};` : ""
          } ${options?.secure ? "secure;" : ""}`;
        });
      },
    },
  });
}

/**
 * Create a Supabase client for server components and server actions
 * 
 * Uses cookies from the request to maintain session state.
 * 
 * @param cookies - Next.js ReadonlyRequestCookies instance
 * @returns Typed Supabase client
 * 
 * @example
 * ```ts
 * import { cookies } from 'next/headers'
 * import { createServerClient } from '@glanz/supabase-client'
 * 
 * const supabase = createServerClient(cookies())
 * ```
 */
export function createServerClient(
  cookies: NextCookies
): SupabaseClient<Database> {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();

  return createSSRServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: {
        path?: string;
        maxAge?: number;
        domain?: string;
        sameSite?: "lax" | "strict" | "none";
        secure?: boolean;
      } }>) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, options);
        });
      },
    },
  });
}

/**
 * Create a standard Supabase client (for non-Next.js usage)
 * 
 * This is a fallback for cases where SSR helpers aren't needed.
 * 
 * @example
 * ```ts
 * import { createClient } from '@glanz/supabase-client'
 * 
 * const supabase = createClient()
 * ```
 */
export function createClient(): SupabaseClient<Database> {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();

  return createSupabaseClient<Database>(url, key);
}

