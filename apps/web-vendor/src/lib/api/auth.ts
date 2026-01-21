/**
 * Authentication utilities for API routes
 * Handles token validation and user extraction
 */

import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

/**
 * Create admin client for server-side operations
 */
export function createAdminClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    return createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}

/**
 * Extract and validate user from request
 */
export async function getAuthenticatedUser(request: NextRequest) {
    const supabase = createAdminClient();

    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
        throw new Error("Unauthorized");
    }

    const token = authHeader.substring(7);
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
        throw new Error("Invalid token");
    }

    return { user, supabase };
}

/**
 * Get vendor ID from authenticated user via vendor_members
 */
export async function getVendorId(supabase: ReturnType<typeof createAdminClient>, userId: string): Promise<string | null> {
    // First check vendor_members (for all team members including owner)
    const { data: membership, error: membershipError } = await supabase
        .from("vendor_members")
        .select("vendor_id")
        .eq("user_id", userId)
        .maybeSingle();

    if (membership && !membershipError) return membership.vendor_id;

    // Fallback: check if user is vendor owner directly (legacy support)
    const { data: vendor, error: vendorError } = await supabase
        .from("vendors")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

    return vendor?.id || null;
}
