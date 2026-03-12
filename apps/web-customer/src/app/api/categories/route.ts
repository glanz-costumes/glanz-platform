/**
 * Categories API - Public endpoint for category listing
 * GET /api/categories - List all active categories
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
 * List categories with optional filters
 */
export async function GET(request: NextRequest) {
    try {
        const supabase = createPublicClient();

        // Parse query params
        const { searchParams } = new URL(request.url);
        const parentId = searchParams.get("parent_id");
        const slug = searchParams.get("slug");
        const eventType = searchParams.get("event_type");
        const includeProductCount = searchParams.get("include_product_count") === "true";

        // Build query - only active categories
        // Note: RLS policy "Public can view active categories" should allow this
        // Categories table doesn't have is_deleted field, only is_active
        // Note: product count removed temporarily due to Supabase query syntax issues
        let query = supabase
            .from("categories")
            .select("*")
            .eq("is_active", true);

        // Filter by slug if provided
        if (slug) {
            query = query.eq("slug", slug);
        }

        // Filter by parent (root categories if parent_id is null)
        if (parentId === "null" || parentId === null) {
            query = query.is("parent_id", null);
        } else if (parentId) {
            query = query.eq("parent_id", parentId);
        }

        // Filter by event type
        if (eventType) {
            query = query.eq("event_type", eventType);
        }

        // Apply ordering and limit after all filters
        // Note: sort_order column doesn't exist in the database, so we only order by name
        query = query
            .order("name", { ascending: true })
            .limit(50);

        const { data: categories, error } = await query;

        if (error) {
            console.error("Categories fetch error:", error);
            console.error("Error details:", {
                message: error.message,
                code: error.code,
                details: error.details,
                hint: error.hint,
            });
            return NextResponse.json({ error: "Failed to fetch categories", details: error.message }, { status: 500 });
        }

        // Type guard to ensure categories is an array
        if (!categories || !Array.isArray(categories)) {
            return NextResponse.json({ error: "Invalid categories data" }, { status: 500 });
        }

        console.log(`Fetched ${categories.length} categories`);

        // Debug: Log first few categories to verify they're being fetched
        if (categories.length > 0) {
            console.log("Sample categories:", categories.slice(0, 3).map(c => ({
                id: c.id,
                name: c.name,
                is_active: c.is_active,
                image_url: c.image_url,
                parent_id: c.parent_id
            })));
        } else {
            console.warn("No categories returned. This might indicate:");
            console.warn("1. No categories exist in database");
            console.warn("2. All categories have is_active = false");
            console.warn("3. RLS policy is blocking access");
            console.warn("4. All categories have parent_id set (not root categories)");
        }

        // Transform categories to match frontend format
        const transformedCategories = categories?.map((category: any) => ({
            id: category.id,
            name: category.name,
            slug: category.slug,
            description: category.description,
            image: category.image_url || category.image || "",
            image_url: category.image_url || category.image || "", // Keep both for compatibility
            parentId: category.parent_id,
            eventType: category.event_type,
            sortOrder: category.sort_order || 0,
            productCount: includeProductCount
                ? (Array.isArray(category.products) ? category.products.length : 0)
                : undefined,
        })) || [];

        return NextResponse.json({
            categories: transformedCategories,
            total: transformedCategories.length,
        }, {
            headers: {
                "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
            }
        });
    } catch (error: any) {
        console.error("Categories API error:", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}

