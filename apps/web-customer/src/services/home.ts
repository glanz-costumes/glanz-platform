/**
 * Home page data fetching services
 */

import { createServerClient, getTopCategories } from "@glanz/supabase-client";
import type { BannerRow, PromotionRow } from "@/types/home";
import type { ProductWithVariants } from "@/types/product";

// Re-export getTopCategories for convenience
export { getTopCategories };

/**
 * Fetch active hero banners
 */
export async function getBanners(supabase: ReturnType<typeof createServerClient>) {
    const now = new Date().toISOString();

    const { data, error } = await supabase
        .from("banners")
        .select("*, categories(slug)")
        .eq("is_active", true)
        .is("vendor_id", null)
        .or(`starts_at.is.null,starts_at.lte.${now}`)
        .or(`ends_at.is.null,ends_at.gt.${now}`)
        .order("position", { ascending: true });

    if (error) {
        console.error("Error fetching banners:", error);
        return [];
    }

    return (data as BannerRow[]) || [];
}

/**
 * Fetch new arrivals (recent products with available stock)
 */
export async function getNewArrivals(supabase: ReturnType<typeof createServerClient>, limit = 8) {
    const { data, error } = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)",
        )
        .eq("is_active", true)
        .eq("is_deleted", false)
        .eq("product_variants.is_available", true)
        .gt("product_variants.stock_quantity", 0)
        .order("created_at", { ascending: false })
        .limit(limit);

    if (error) {
        console.error("Error fetching new arrivals:", error);
        return [];
    }

    return (data as ProductWithVariants[]) || [];
}

/**
 * Fetch best sellers (manually curated from promotions, with automatic fallback)
 */
export async function getBestSellers(supabase: ReturnType<typeof createServerClient>, limit = 8) {
    // 1. Try to fetch manually curated best sellers
    const { data: curatedData, error: curatedError } = await supabase
        .from("promotions")
        .select(`
            products!inner(
                *, categories(id, name, slug), 
                product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                product_variants(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)
            )
        `)
        .eq("promotion_type", "best_seller")
        .eq("is_active", true)
        .eq("products.is_active", true)
        .eq("products.is_deleted", false)
        .order("position", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(limit);

    if (curatedError) {
        console.error("Error fetching curated best sellers:", curatedError);
    }

    if (!curatedError && curatedData && curatedData.length > 0) {
        return curatedData.map(item => item.products) as any as ProductWithVariants[];
    }

    // 2. Fallback to automatic logic
    const { data, error } = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)",
        )
        .eq("is_active", true)
        .eq("is_deleted", false)
        .eq("product_variants.is_available", true)
        .gt("product_variants.stock_quantity", 0)
        .order("order_count", { ascending: false })
        .limit(limit);

    if (error) {
        console.error("Error fetching best sellers:", error);
        return [];
    }

    return (data as ProductWithVariants[]) || [];
}

/**
 * Fetch active promotions (Special Deals)
 */
export async function getPromotions(supabase: ReturnType<typeof createServerClient>, limit = 8) {
    const { data, error } = await supabase
        .from("promotions")
        .select(
            `
            id,
            products!inner(
                *,
                categories(id, name, slug),
                product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                product_variants(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)
            )
        `,
        )
        .eq("promotion_type", "special_deal") // Admin manages "special_deal" strictly
        .eq("is_active", true)
        .eq("products.is_active", true)
        .eq("products.is_deleted", false)
        .order("position", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(limit);

    if (error) {
        console.error("Error fetching promotions:", error);
        return [];
    }

    return (data as any as PromotionRow[]) || [];
}

/**
 * Fetch featured products (products marked as featured by admin)
 */
export async function getFeaturedProducts(supabase: ReturnType<typeof createServerClient>, limit = 10) {
    const now = new Date().toISOString();
    
    const { data, error } = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)",
        )
        .eq("is_active", true)
        .eq("is_deleted", false)
        .eq("is_featured", true)
        .or(`featured_until.is.null,featured_until.gt.${now}`)
        .eq("product_variants.is_available", true)
        .gt("product_variants.stock_quantity", 0)
        .order("created_at", { ascending: false })
        .limit(limit);

    if (error) {
        console.error("Error fetching featured products:", error);
        return [];
    }

    return (data as ProductWithVariants[]) || [];
}

/**
 * Fetch trending products (manually curated, with view_count fallback)
 */
export async function getTrendingProducts(supabase: ReturnType<typeof createServerClient>, limit = 10) {
    // 1. Try manually curated trending products
    const { data: curatedData, error: curatedError } = await supabase
        .from("promotions")
        .select(`
            products!inner(
                *, categories(id, name, slug), 
                product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                product_variants(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)
            )
        `)
        .eq("promotion_type", "trending_now")
        .eq("is_active", true)
        .eq("products.is_active", true)
        .eq("products.is_deleted", false)
        .order("position", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(limit);

    if (curatedError) {
        console.error("Error fetching curated trending products:", curatedError);
    }

    if (!curatedError && curatedData && curatedData.length > 0) {
        return curatedData.map(item => item.products) as any as ProductWithVariants[];
    }

    // 2. Fallback to most viewed
    const { data, error } = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)",
        )
        .eq("is_active", true)
        .eq("is_deleted", false)
        .eq("product_variants.is_available", true)
        .gt("product_variants.stock_quantity", 0)
        .gt("view_count", 0) // Only products with views
        .order("view_count", { ascending: false })
        .limit(limit);

    if (error) {
        console.error("Error fetching trending products:", error);
        return [];
    }

    return (data as ProductWithVariants[]) || [];
}

/**
 * Fetch minimum prices for different gender categories
 * Optimized to use fewer queries and cache the result
 */
export async function getGenderMinPrices(supabase: ReturnType<typeof createServerClient>) {
    const genders = ["male", "female", "child"];
    const results: Record<string, number> = {};

    // Optimization: Fetch min price per gender individually to avoid fetching all products
    await Promise.all(
        genders.map(async (gender) => {
            const { data } = await supabase
                .from("products")
                .select("base_price")
                .eq("is_active", true)
                .eq("is_deleted", false)
                .overlaps("gender", [gender])
                .order("base_price", { ascending: true })
                .limit(1)
                .maybeSingle();
            
            if (data?.base_price) {
                results[gender] = data.base_price;
            }
        })
    );

    return results;
}

/**
 * Fetch top rated reviews for homepage testimonials
 */
export async function getTopReviews(supabase: ReturnType<typeof createServerClient>, limit = 6) {
    const { data, error } = await supabase
        .from("reviews")
        .select(`
            id,
            rating,
            comment,
            created_at,
            users (
                full_name,
                avatar_url
            ),
            products (
                name,
                slug
            )
        `)
        .eq("is_approved", true)
        .gte("rating", 4)
        .order("created_at", { ascending: false })
        .limit(limit);

    if (error) {
        // console.error("Error fetching top reviews:", error);
        return [];
    }

    return data || [];
}

/**
 * Fetch featured vendors for homepage
 */
export async function getFeaturedVendors(supabase: ReturnType<typeof createServerClient>, limit = 6) {
    const { data, error } = await supabase
        .from("vendors")
        .select(`
            id,
            store_name,
            slug:store_slug,
            logo_url,
            rating_average,
            rating_count,
            description
        `)
        .eq("status", "active")
        .eq("is_featured", true)
        .limit(limit);

    if (error) {
        console.error("Error fetching featured vendors:", error);
        return [];
    }

    return data || [];
}

/**
 * Fetch products by slugs (for recently viewed)
 */
export async function getProductsBySlugs(supabase: ReturnType<typeof createServerClient>, slugs: string[]) {
    if (!slugs || slugs.length === 0) {
        return [];
    }

    // Extract base slugs (remove query params like ?color=...)
    const baseSlugs = slugs.map(slug => slug.split('?')[0]);

    const { data, error } = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)",
        )
        .in("slug", baseSlugs)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .eq("product_variants.is_available", true)
        .gt("product_variants.stock_quantity", 0);

    if (error) {
        console.error("Error fetching products by slugs:", error);
        return [];
    }

    // Maintain the order from slugs array
    const productsMap = new Map((data || []).map((p: any) => [p.slug, p]));
    const orderedProducts = baseSlugs
        .map(slug => productsMap.get(slug))
        .filter(Boolean) as ProductWithVariants[];

    return orderedProducts;
}