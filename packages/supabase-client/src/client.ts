/**
 * Supabase Client Initialization
 *
 * Provides both browser and server-side Supabase client factories
 * for Next.js App Router compatibility.
 */

import { createBrowserClient as createSSRBrowserClient, createServerClient as createSSRServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
// Database type - will be generated from Supabase schema
// For now, using a generic type that matches our table structure
type Database = any; // This is actually the intended use for a generic client that hasn't generated types yet
type BrowserGlobal = typeof globalThis & {
    __glanzBrowserSupabaseClient?: SupabaseClient<Database>;
};
// Type for Next.js cookies (compatible with both versions)
type NextCookies = {
    getAll(): Array<{ name: string; value: string }>;
    set(
        name: string,
        value: string,
        options?: {
            path?: string;
            maxAge?: number;
            domain?: string;
            sameSite?: "lax" | "strict" | "none";
            secure?: boolean;
        }
    ): void;
};

/**
 * Get Supabase URL from environment variables
 */
function getSupabaseUrl(): string {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!url) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL environment variable");
    }
    return url;
}

/**
 * Get Supabase anon key from environment variables
 */
function getSupabaseAnonKey(): string {
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
    if (!key) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY) environment variable");
    }
    return key;
}

/**
 * Clear malformed browser auth cache entries that can trigger
 * "Invalid Refresh Token: Refresh Token Not Found" on startup.
 */
function sanitizeBrowserAuthCache(): void {
    if (typeof window === "undefined") return;

    const keys = Object.keys(window.localStorage).filter(
        (key) => key.startsWith("sb-") && key.endsWith("-auth-token")
    );

    keys.forEach((key) => {
        const raw = window.localStorage.getItem(key);
        if (!raw) return;

        try {
            const parsed = JSON.parse(raw);

            // Supabase stores currentSession in auth cache; if refresh_token is missing,
            // the next refresh call fails with 400 invalid refresh token.
            const refreshToken = parsed?.currentSession?.refresh_token;
            if (!refreshToken) {
                window.localStorage.removeItem(key);
            }
        } catch {
            // Corrupted JSON should be removed to avoid repeated auth failures.
            window.localStorage.removeItem(key);
        }
    });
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
    const browserGlobal = globalThis as BrowserGlobal;
    if (browserGlobal.__glanzBrowserSupabaseClient) {
        return browserGlobal.__glanzBrowserSupabaseClient;
    }

    sanitizeBrowserAuthCache();

    const url = getSupabaseUrl();
    const key = getSupabaseAnonKey();

    const cookieName = process.env.NEXT_PUBLIC_AUTH_COOKIE_NAME;

    // Use @supabase/ssr with cookie options for PKCE flow
    browserGlobal.__glanzBrowserSupabaseClient = createSSRBrowserClient<Database>(url, key, {
        cookieOptions: {
            name: cookieName,
            // Ensure cookies work across the domain
            path: "/",
            // Use secure cookies in production only (allows localhost in dev)
            secure: process.env.NODE_ENV === "production",
            // Allow cookies to be sent with same-site requests
            sameSite: "lax",
            // Max age for auth cookies (7 days)
            maxAge: 60 * 60 * 24 * 7,
            // Domain for cookies (empty for current domain)
            domain: undefined,
        },
    });

    return browserGlobal.__glanzBrowserSupabaseClient;
}

/**
 * Create a Supabase client for server components and server actions
 *
 * Uses cookies from the request to maintain session state.
 *
 * @param cookies - Next.js ReadonlyRequestCookies instance
 * @param authHeader - Optional Authorization header (e.g., from mobile app)
 * @returns Typed Supabase client
 *
 * @example
 * ```ts
 * import { cookies, headers } from 'next/headers'
 * import { createServerClient } from '@glanz/supabase-client'
 *
 * const supabase = createServerClient(cookies(), headers().get('authorization'))
 * ```
 */
export function createServerClient(cookies: NextCookies, authHeader?: string | null): SupabaseClient<Database> {
    const url = getSupabaseUrl();
    const key = getSupabaseAnonKey();

    const cookieName = process.env.NEXT_PUBLIC_AUTH_COOKIE_NAME;

    return createSSRServerClient<Database>(url, key, {
        global: {
            headers: authHeader ? { Authorization: authHeader } : undefined,
        },
        cookies: {
            getAll() {
                return cookies.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookies.set(name, value, options as any);
                    });
                } catch {
                    // setAll may be called from Server Component which can't set cookies
                    // This can be ignored if middleware refreshes sessions
                }
            },
        },
        cookieOptions: {
            name: cookieName,
        }
    }) as SupabaseClient<Database>;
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

/**
 * Get Supabase service role key from environment variables
 * This key has admin access and should only be used server-side
 */
function getSupabaseServiceRoleKey(): string {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!key) {
        const errorMessage =
            "Missing SUPABASE_SERVICE_ROLE_KEY environment variable. " +
            "This key is required for admin operations. " +
            "Please set it in your .env.local file and restart the server.";

        // In development, provide more helpful error message
        if (process.env.NODE_ENV === "development") {
            console.error("❌ Configuration Error:", errorMessage);
            console.error("📝 Make sure you have created apps/web-admin/.env.local with:");
            console.error("   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here");
        }

        throw new Error(errorMessage);
    }

    // Validate key format (JWT tokens start with eyJ)
    if (!key.startsWith("eyJ")) {
        console.warn("⚠️  SUPABASE_SERVICE_ROLE_KEY format may be incorrect (should start with 'eyJ')");
    }

    return key;
}

/**
 * Create a Supabase admin client with service role key
 *
 * WARNING: This bypasses RLS policies. Only use on trusted server-side code.
 *
 * Use cases:
 * - Creating user accounts via admin.createUser
 * - Admin operations that bypass RLS
 * - Background jobs and cron tasks
 *
 * @example
 * ```ts
 * import { createAdminClient } from '@glanz/supabase-client'
 *
 * // Server-side only
 * const adminClient = createAdminClient()
 * const { data, error } = await adminClient.auth.admin.createUser({ ... })
 * ```
 */
export function createAdminClient(): SupabaseClient<Database> {
    const url = getSupabaseUrl();
    const key = getSupabaseServiceRoleKey();

    return createSupabaseClient<Database>(url, key, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });
}
