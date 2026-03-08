/**
 * Vendor data fetching services
 */

import { createServerClient } from "@glanz/supabase-client";

/**
 * Fetch a vendor by their slug
 */
export async function getVendorBySlug(supabase: ReturnType<typeof createServerClient>, slug: string) {
    const { data, error } = await supabase
        .from("vendors")
        .select(`
            id,
            store_name,
            store_slug,
            description,
            logo_url,
            banner_url,
            banner_video_url,
            rating_average,
            rating_count,
            city,
            state,
            total_products,
            total_orders
        `)
        .eq("store_slug", slug)
        .eq("status", "active")
        .single();

    if (error) {
        console.error("Error fetching vendor by slug:", error);
        return null;
    }

    return data;
}
