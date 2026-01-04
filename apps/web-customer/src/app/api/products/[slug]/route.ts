/**
 * Product Detail API - Public endpoint for single product details
 * GET /api/products/[slug] - Get single product with variants, reviews, and vendor info
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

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
 * Get product by slug with variants, reviews, and vendor info
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const supabase = createPublicClient();

        // Get product with category and vendor info
        const { data: product, error: productError } = await supabase
            .from("products")
            .select(
                `
                *,
                category:categories(id, name, slug, image_url),
                vendor:vendors(id, store_name, business_name, status, rating_average, total_sales)
            `
            )
            .eq("slug", slug)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .single();

        if (productError || !product) {
            return NextResponse.json(
                { error: "Product not found" },
                { status: 404 }
            );
        }

        // Check if vendor is active (products table has vendor_id, need to check vendor status)
        // Since we're selecting vendor, check its status
        if (!product.vendor || product.vendor.status !== "active") {
            return NextResponse.json(
                { error: "Product not available" },
                { status: 404 }
            );
        }

        // Get product variants (non-deleted, available)
        const { data: variants, error: variantsError } = await supabase
            .from("product_variants")
            .select("*")
            .eq("product_id", product.id)
            .eq("is_deleted", false)
            .eq("is_available", true)
            .order("created_at", { ascending: true });

        if (variantsError) {
            console.error("Variants fetch error:", variantsError);
        }

        // Get reviews (approved, recent first)
        const { data: reviews, error: reviewsError } = await supabase
            .from("reviews")
            .select(
                `
                id,
                rating,
                comment,
                created_at,
                customer:users!reviews_customer_id_fkey(id, full_name, email)
            `
            )
            .eq("product_id", product.id)
            .eq("is_approved", true)
            .order("created_at", { ascending: false })
            .limit(20);

        if (reviewsError) {
            console.error("Reviews fetch error:", reviewsError);
        }

        // Get related products (same category, limit 4)
        const { data: relatedProducts, error: relatedError } = await supabase
            .from("products")
            .select(
                `
                id,
                name,
                slug,
                base_price,
                compare_at_price,
                primary_image_url,
                image_urls,
                rating_average,
                rating_count,
                category:categories(id, name, slug)
            `
            )
            .eq("category_id", product.category_id)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .neq("id", product.id)
            .limit(4);

        if (relatedError) {
            console.error("Related products fetch error:", relatedError);
        }

        // Transform product data
        const transformedProduct = {
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            shortDescription: product.short_description,
            price: Number(product.base_price),
            originalPrice: product.compare_at_price ? Number(product.compare_at_price) : undefined,
            images: product.image_urls && product.image_urls.length > 0 
                ? product.image_urls 
                : (product.primary_image_url ? [product.primary_image_url] : []),
            category: product.category ? {
                id: product.category.id,
                name: product.category.name,
                slug: product.category.slug,
            } : null,
            vendor: product.vendor ? {
                id: product.vendor.id,
                storeName: product.vendor.store_name,
                businessName: product.vendor.business_name,
                rating: product.vendor.rating_average ? Number(product.vendor.rating_average) : 0,
                totalSales: product.vendor.total_sales || 0,
            } : null,
            variants: (variants || []).map((v: any) => ({
                id: v.id,
                name: v.name,
                sku: v.sku,
                size: v.size,
                color: v.color,
                style: v.style,
                material: v.material,
                price: Number(v.price),
                originalPrice: v.compare_at_price ? Number(v.compare_at_price) : undefined,
                stock: v.stock_quantity || 0,
                imageUrl: v.image_url,
            })),
            reviews: (reviews || []).map((r: any) => ({
                id: r.id,
                rating: r.rating,
                comment: r.comment,
                customerName: r.customer?.full_name || "Anonymous",
                createdAt: r.created_at,
            })),
            relatedProducts: (relatedProducts || []).map((p: any) => ({
                id: p.id,
                name: p.name,
                slug: p.slug,
                price: Number(p.base_price),
                originalPrice: p.compare_at_price ? Number(p.compare_at_price) : undefined,
                image: p.primary_image_url || (p.image_urls && p.image_urls[0]) || "",
                rating: p.rating_average ? Number(p.rating_average) : 0,
                reviewCount: p.rating_count || 0,
                category: p.category ? {
                    id: p.category.id,
                    name: p.category.name,
                    slug: p.category.slug,
                } : null,
            })),
            rating: product.rating_average ? Number(product.rating_average) : 0,
            reviewCount: product.rating_count || 0,
            viewCount: product.view_count || 0,
            isFeatured: product.is_featured || false,
            createdAt: product.created_at,
        };

        return NextResponse.json({ product: transformedProduct });
    } catch (error: any) {
        console.error("Product detail API error:", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}

