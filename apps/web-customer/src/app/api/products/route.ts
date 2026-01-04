/**
 * Products API - Public endpoint for customer-facing product listing
 * GET /api/products - List all active products with filters
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Create public client for customer-facing APIs (uses anon key)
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
 * List products with filters, search, and pagination
 */
export async function GET(request: NextRequest) {
    try {
        const supabase = createPublicClient();

        // Parse query params
        const { searchParams } = new URL(request.url);
        const search = searchParams.get("search");
        const categoryId = searchParams.get("category_id");
        const categorySlug = searchParams.get("category_slug");
        const isFeatured = searchParams.get("featured");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "20");
        const sortBy = searchParams.get("sort_by") || "created_at"; // created_at, price_asc, price_desc, name
        const sortOrder = searchParams.get("sort_order") || "desc";

        // Build query - only fetch active, non-deleted products
        // RLS policies should ensure only products from active vendors are accessible
        let query = supabase
            .from("products")
            .select(
                `
                id,
                name,
                slug,
                description,
                short_description,
                base_price,
                compare_at_price,
                primary_image_url,
                image_urls,
                is_featured,
                rating_average,
                rating_count,
                view_count,
                created_at,
                category:categories(id, name, slug, image_url),
                vendor:vendors(id, store_name, business_name, status)
            `,
                { count: "exact" }
            )
            .eq("is_active", true)
            .eq("is_deleted", false)

        // Search filter
        if (search) {
            query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%,short_description.ilike.%${search}%`);
        }

        // Category filter (by ID or slug)
        if (categoryId) {
            query = query.eq("category_id", categoryId);
        } else if (categorySlug) {
            // Need to join categories table - using a different approach
            const { data: category } = await supabase
                .from("categories")
                .select("id")
                .eq("slug", categorySlug)
                .eq("is_active", true)
                .single();
            
            if (category) {
                query = query.eq("category_id", category.id);
            }
        }

        // Featured filter
        if (isFeatured === "true") {
            query = query.eq("is_featured", true);
        }

        // Sort
        let sortColumn = "created_at";
        let ascending = false;
        
        switch (sortBy) {
            case "price_asc":
                sortColumn = "base_price";
                ascending = true;
                break;
            case "price_desc":
                sortColumn = "base_price";
                ascending = false;
                break;
            case "name":
                sortColumn = "name";
                ascending = true;
                break;
            case "rating":
                sortColumn = "rating_average";
                ascending = false;
                break;
            default:
                sortColumn = "created_at";
                ascending = sortOrder === "asc";
        }
        
        query = query.order(sortColumn, { ascending });

        // Pagination
        const from = (page - 1) * limit;
        query = query.range(from, from + limit - 1);

        const { data: products, count, error } = await query;

        if (error) {
            console.error("Products fetch error:", error);
            return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
        }

        // Transform products to match frontend format
        // Filter out products from inactive vendors
        const transformedProducts = products
            ?.filter((product) => product.vendor?.status === "active")
            .map((product) => ({
                id: product.id,
                name: product.name,
                slug: product.slug,
                description: product.description,
                shortDescription: product.short_description,
                price: Number(product.base_price),
                originalPrice: product.compare_at_price ? Number(product.compare_at_price) : undefined,
                image: product.primary_image_url || (product.image_urls && product.image_urls[0]) || "",
                images: product.image_urls || [],
                category: product.category ? {
                    id: product.category.id,
                    name: product.category.name,
                    slug: product.category.slug,
                } : null,
                vendor: product.vendor ? {
                    id: product.vendor.id,
                    storeName: product.vendor.store_name,
                } : null,
                rating: product.rating_average ? Number(product.rating_average) : 0,
                reviewCount: product.rating_count || 0,
                isFeatured: product.is_featured || false,
                createdAt: product.created_at,
            })) || [];

        return NextResponse.json({
            products: transformedProducts,
            total: count || 0,
            page,
            limit,
            totalPages: Math.ceil((count || 0) / limit),
        });
    } catch (error: any) {
        console.error("Products API error:", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}

