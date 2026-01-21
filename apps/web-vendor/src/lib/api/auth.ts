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
 * Optimized: Uses parallel queries for better performance
 */
export async function getVendorId(supabase: ReturnType<typeof createAdminClient>, userId: string): Promise<string | null> {
    // Parallel queries for better performance (both queries execute simultaneously)
    const [membershipRes, vendorRes] = await Promise.all([
        supabase.from("vendor_members").select("vendor_id").eq("user_id", userId).maybeSingle(),
        supabase.from("vendors").select("id").eq("user_id", userId).maybeSingle(),
    ]);

    // Return first found result
    if (membershipRes.data && !membershipRes.error) return membershipRes.data.vendor_id;
    if (vendorRes.data && !vendorRes.error) return vendorRes.data.id;

    return null;
}
