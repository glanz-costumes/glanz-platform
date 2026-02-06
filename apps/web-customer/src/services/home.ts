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
            "*, categories(id, name, slug), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size)",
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
 * Fetch best sellers (products ordered by order_count)
 */
export async function getBestSellers(supabase: ReturnType<typeof createServerClient>, limit = 8) {
    const { data, error } = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size)",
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
 * Fetch active promotions (deals of the week)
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
                product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size)
            )
        `,
        )
        .eq("is_active", true)
        .eq("products.is_active", true)
        .eq("products.is_deleted", false)
        .eq("products.product_variants.is_available", true)
        .gt("products.product_variants.stock_quantity", 0)
        .order("created_at", { ascending: false })
        .limit(limit);

    if (error) {
        console.error("Error fetching promotions:", error);
        return [];
    }

    return (data as PromotionRow[]) || [];
}
