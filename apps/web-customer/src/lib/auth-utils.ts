/**
 * Authentication Utility Functions
 * Professional, MNC-level authentication helpers
 */

import { SupabaseClient } from "@supabase/supabase-js";

export interface PollOptions {
    maxWait?: number; // Maximum time to wait in milliseconds
    interval?: number; // Polling interval in milliseconds
    exponentialBackoff?: boolean; // Use exponential backoff
}

/**
 * Polls for user record existence with exponential backoff
 * Returns the user record if found, null if timeout
 */
interface UserRecord {
    id: string;
    email: string;
    role: string;
    full_name: string | null;
    phone: string | null;
    avatar_url: string | null;
    is_email_verified: boolean;
    is_phone_verified: boolean;
}

export async function pollForUserRecord(
    supabase: SupabaseClient,
    userId: string,
    options: PollOptions = {}
): Promise<UserRecord | null> {
    const {
        maxWait = 5000, // 5 seconds default
        interval = 200, // 200ms default interval
        exponentialBackoff = true,
    } = options;

    const startTime = Date.now();
    let currentInterval = interval;
    let attempt = 0;

    while (Date.now() - startTime < maxWait) {
        try {
            const { data, error } = await supabase
                .from("users")
                .select("id, email, role, full_name, phone, avatar_url, is_email_verified, is_phone_verified")
                .eq("id", userId)
                .maybeSingle();

            if (error) {
                // console.warn(`[Auth] Poll attempt ${attempt + 1} failed:`, error.message);
            } else if (data) {
                // console.log(`[Auth] User record found after ${attempt + 1} attempt(s)`);
                return data;
            }

            // Wait before next attempt
            if (exponentialBackoff) {
                currentInterval = Math.min(interval * Math.pow(2, attempt), 1000); // Cap at 1 second
            }

            await new Promise((resolve) => setTimeout(resolve, currentInterval));
            attempt++;
        } catch (error) {
            // console.error(`[Auth] Poll error on attempt ${attempt + 1}:`, error);
            await new Promise((resolve) => setTimeout(resolve, currentInterval));
            attempt++;
        }
    }

    // console.warn(`[Auth] User record not found after ${maxWait}ms (${attempt} attempts)`);
    return null;
}

/**
 * Creates a user record in the database
 * Returns the created user record or null if failed
 */
interface AuthUserMetadata {
    full_name?: string;
    [key: string]: unknown;
}

interface AuthUserInput {
    id: string;
    email?: string;
    user_metadata?: AuthUserMetadata;
    email_confirmed_at?: string | null;
}

export async function createUserRecord(supabase: SupabaseClient, authUser: AuthUserInput): Promise<UserRecord | null> {
    try {
        const { data, error } = await supabase
            .from("users")
            .insert({
                id: authUser.id,
                email: authUser.email || "",
                role: "customer",
                full_name: authUser.user_metadata?.full_name || "",
                is_email_verified: authUser.email_confirmed_at ? true : false,
                is_phone_verified: false,
            })
            .select()
            .single();

        if (error) {
            // Check if it's a duplicate (user already exists)
            if (error.code === "23505") {
                // console.log("[Auth] User record already exists, fetching...");
                const { data: existingUser } = await supabase.from("users").select("*").eq("id", authUser.id).single();
                return existingUser;
            }
            // console.error("[Auth] Failed to create user record:", error);
            return null;
        }

        // console.log("[Auth] User record created successfully");
        return data;
    } catch (error) {
        // console.error("[Auth] Error creating user record:", error);
        return null;
    }
}

/**
 * Ensures user record exists - polls first, creates if needed
 * Returns the user record or null if failed
 */
export async function ensureUserRecord(supabase: SupabaseClient, authUser: AuthUserInput): Promise<UserRecord | null> {
    // First, try polling for existing record (database trigger might have created it)
    const existingRecord = await pollForUserRecord(supabase, authUser.id, {
        maxWait: 3000, // Wait 3 seconds for trigger
        interval: 200,
    });

    if (existingRecord) {
        return existingRecord;
    }

    // If not found, try to create it manually
    // console.log("[Auth] User record not found, attempting to create...");
    return await createUserRecord(supabase, authUser);
}

/**
 * Validates email format
 */
export function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validates password strength
 */
export function validatePassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
        errors.push("Password must be at least 8 characters long");
    }

    if (!/[A-Z]/.test(password)) {
        errors.push("Password must contain at least one uppercase letter");
    }

    if (!/[a-z]/.test(password)) {
        errors.push("Password must contain at least one lowercase letter");
    }

    if (!/[0-9]/.test(password)) {
        errors.push("Password must contain at least one number");
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        errors.push("Password must contain at least one special character (e.g., !@#$%)");
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Checks if session needs refresh and refreshes it proactively
 * Refreshes 5 minutes before expiration to prevent unexpected logouts
 * Returns whether the session was refreshed and the expiration timestamp
 */
export async function refreshSessionIfNeeded(
    supabase: SupabaseClient
): Promise<{ refreshed: boolean; expiresAt: number | null; isExpired: boolean }> {
    try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (userError || sessionError) {
            // console.error("[Auth] Session check error in refreshSessionIfNeeded:", userError || sessionError);
            return { refreshed: false, expiresAt: null, isExpired: true };
        }

        if (!session || !session.expires_at) {
            return { refreshed: false, expiresAt: null, isExpired: !session };
        }

        const expiresAt = session.expires_at * 1000; // Convert to milliseconds
        const now = Date.now();
        const timeUntilExpiry = expiresAt - now;
        const fiveMinutes = 5 * 60 * 1000; // 5 minutes in milliseconds

        // Check if session is already expired
        if (timeUntilExpiry <= 0) {
            // console.warn("[Auth] Session has expired");
            return { refreshed: false, expiresAt: expiresAt, isExpired: true };
        }

        // If session expires in less than 5 minutes, refresh it proactively
        if (timeUntilExpiry < fiveMinutes) {
            const {
                data: { session: newSession },
                error: refreshError,
            } = await supabase.auth.refreshSession();

            if (refreshError) {
                // console.error("[Auth] Session refresh failed:", refreshError);
                // If refresh fails, check if it's because session is expired
                const isExpired =
                    refreshError.message?.toLowerCase().includes("expired") ||
                    refreshError.message?.toLowerCase().includes("invalid");
                return { refreshed: false, expiresAt: expiresAt, isExpired };
            }

            if (newSession && newSession.expires_at) {
                // console.log("[Auth] Session refreshed proactively");
                return {
                    refreshed: true,
                    expiresAt: newSession.expires_at * 1000,
                    isExpired: false,
                };
            }
        }

        return { refreshed: false, expiresAt: expiresAt, isExpired: false };
    } catch (error) {
        // console.error("[Auth] Error in refreshSessionIfNeeded:", error);
        return { refreshed: false, expiresAt: null, isExpired: true };
    }
}
