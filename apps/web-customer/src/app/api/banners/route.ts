/**
 * Banners API - Public endpoint for homepage banners
 * GET /api/banners - Get active banners for homepage
 */

import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

// Create public client for customer-facing APIs
function createPublicClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    if (!supabaseUrl || !anonKey) {
        throw new Error("Missing Supabase environment variables");
    }

    return createClient(supabaseUrl, anonKey, {
        auth: { persistSession: false },
    });
}

/**
 * Get active banners (currently active based on date ranges)
 */
export async function GET(request: NextRequest) {
    try {
        const supabase = createPublicClient();
        const now = new Date().toISOString();

        // Get active banners
        // - is_active = true
        // - starts_at is null or in the past
        // - ends_at is null or in the future
        let query = supabase
            .from("banners")
            .select("*")
            .eq("is_active", true)
            .order("position", { ascending: true })
            .order("created_at", { ascending: false });

        const { data: banners, error } = await query;

        if (error) {
            console.error("Banners fetch error:", error);
            return NextResponse.json({ error: "Failed to fetch banners" }, { status: 500 });
        }

        // Filter by date ranges (client-side filtering since Supabase doesn't support complex date queries easily)
        const activeBanners = (banners || []).filter((banner: any) => {
            const startsAt = banner.starts_at ? new Date(banner.starts_at) : null;
            const endsAt = banner.ends_at ? new Date(banner.ends_at) : null;
            const nowDate = new Date(now);

            // Check start date
            if (startsAt && startsAt > nowDate) {
                return false;
            }

            // Check end date
            if (endsAt && endsAt < nowDate) {
                return false;
            }

            return true;
        });

        // Transform banners to match shared format (snake_case)
        const transformedBanners = activeBanners.map((banner: any) => ({
            id: banner.id,
            title: banner.title,
            subtitle: banner.subtitle,
            image_url: banner.image_url,
            mobile_image_url: banner.mobile_image_url || banner.image_url,
            link_type: banner.link_type,
            link_url: banner.link_url,
            category_id: banner.category_id,
            product_id: banner.product_id,
            vendor_id: banner.vendor_id,
            button_text: banner.button_text || "Shop Now",
        }));

        return NextResponse.json({
            banners: transformedBanners,
            total: transformedBanners.length,
        }, {
            headers: {
                "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
                "X-API-Revision": "2026-03-08-v1",
            }
        });
    } catch (error: any) {
        console.error("Banners API error:", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}

