/**
 * Products data fetching services
 */

import { createServerClient, getCategories } from "@glanz/supabase-client";
import type { ProductWithRelations } from "@/types/product";

// Re-export getCategories for convenience
export { getCategories };

/**
 * Search filter parameters for product queries
 */
export interface ProductSearchParams {
    categorySlugs?: string[];
    genders?: string[];
    ageGroups?: string[];
    searchQuery?: string;
    includeOutOfStock?: boolean;
    sort?: "newest" | "price_asc" | "price_desc" | "popularity" | "most_viewed";
    minPrice?: number;
    maxPrice?: number;
    showDeals?: boolean;
    vendorId?: string;
    limit?: number;
    cursor?: string;
}

/**
 * Parse search params from URL into ProductSearchParams
 */
export function parseProductSearchParams(searchParams: {
    [key: string]: string | string[] | undefined;
}): ProductSearchParams {
    const categoryParam = searchParams.category;
    const genderParam = searchParams.gender;
    const ageGroupParam = searchParams.age_group;

    return {
        categorySlugs: Array.isArray(categoryParam) ? categoryParam : categoryParam ? [categoryParam] : [],
        genders: Array.isArray(genderParam) ? genderParam : genderParam ? [genderParam] : [],
        ageGroups: Array.isArray(ageGroupParam) ? ageGroupParam : ageGroupParam ? [ageGroupParam] : [],
        searchQuery: searchParams.search as string | undefined,
        includeOutOfStock: searchParams.include_out_of_stock === "true",
        sort: (searchParams.sort as ProductSearchParams["sort"]) || "newest",
        minPrice: searchParams.min_price ? parseFloat(searchParams.min_price as string) : undefined,
        maxPrice: searchParams.max_price ? parseFloat(searchParams.max_price as string) : undefined,
        showDeals: searchParams.deals === "true",
        vendorId: searchParams.vendor_id as string | undefined,
        limit: 20,
        cursor: searchParams.cursor as string | undefined,
    };
}

/**
 * Fetch products with filters applied
 */
export async function getProducts(
    supabase: ReturnType<typeof createServerClient>,
    params: ProductSearchParams,
): Promise<{ products: ProductWithRelations[]; totalCount: number | null; nextCursor: string | null }> {
    const {
        categorySlugs = [],
        genders = [],
        ageGroups = [],
        searchQuery,
        includeOutOfStock = false,
        sort = "newest",
        minPrice,
        maxPrice,
        showDeals = false,
        vendorId,
        limit = 20,
        cursor,
    } = params;

    // Resolve category slugs to IDs if provided
    let categoryIds: string[] = [];
    if (categorySlugs.length > 0) {
        const { data: catData } = await supabase.from("categories").select("id").in("slug", categorySlugs);
        if (catData && catData.length > 0) {
            categoryIds = catData.map((c) => c.id);
        }
    }

    // Build products query with all filters applied
    // Optimization: Select only required fields for the product card to reduce payload size
    const productFields = `
        id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, listing_mode, total_stock,
        categories(id, name, slug), 
        product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
        product_variants${!includeOutOfStock ? "!inner" : ""}(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)
    `.replace(/\s+/g, ' ').trim();
    
    let selectQuery = productFields;

    if (showDeals) {
        selectQuery += ", promotions!inner(id)";
    }

    let productsQuery = supabase
        .from("products")
        .select(selectQuery)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .filter("product_colors.is_deleted", "eq", false)
        .filter("product_colors.product_color_images.is_deleted", "eq", false);

    if (showDeals) {
        productsQuery = productsQuery.eq("promotions.is_active", true);
    }

    // Apply stock filter at database level
    if (!includeOutOfStock) {
        productsQuery = productsQuery.eq("product_variants.is_available", true).gt("product_variants.stock_quantity", 0);
    }

    // Apply search filter
    if (searchQuery && searchQuery.trim()) {
        const { data: matchingCategories } = await supabase
            .from("categories")
            .select("id")
            .eq("is_active", true)
            .eq("is_deleted", false)
            .ilike("name", `%${searchQuery}%`);

        const matchingCategoryIds = (matchingCategories || []).map((c) => c.id);

        if (matchingCategoryIds.length > 0) {
            productsQuery = productsQuery.or(
                `name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,short_description.ilike.%${searchQuery}%,category_id.in.(${matchingCategoryIds.join(",")})`,
            );
        } else {
            productsQuery = productsQuery.or(
                `name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,short_description.ilike.%${searchQuery}%`,
            );
        }
    }

    // Apply gender filter
    if (genders.length > 0) {
        productsQuery = productsQuery.overlaps("gender", genders);
    }

    // Apply age group filter
    if (ageGroups.length > 0) {
        productsQuery = productsQuery.overlaps("age_group", ageGroups);
    }

    // Apply category filter
    if (categoryIds.length === 1) {
        productsQuery = productsQuery.eq("category_id", categoryIds[0]);
    } else if (categoryIds.length > 1) {
        productsQuery = productsQuery.in("category_id", categoryIds);
    }

    // Apply price filters
    if (minPrice !== undefined) {
        productsQuery = productsQuery.gte("base_price", minPrice);
    }
    if (maxPrice !== undefined) {
        productsQuery = productsQuery.lte("base_price", maxPrice);
    }
    
    // Apply vendor filter
    if (vendorId) {
        productsQuery = productsQuery.eq("vendor_id", vendorId);
    }

    // Apply cursor-based pagination
    if (cursor) {
        // Assume sorting by created_at desc for infinite scroll stability
        // If sorting changes, cursor logic might need adjustment but created_at is safest default
        productsQuery = productsQuery.lt("created_at", cursor);
    }

    // Apply sorting
    switch (sort) {
        case "price_asc":
            productsQuery = productsQuery.order("base_price", { ascending: true });
            break;
        case "price_desc":
            productsQuery = productsQuery.order("base_price", { ascending: false });
            break;
        case "popularity":
            productsQuery = productsQuery.order("order_count", { ascending: false });
            break;
        case "most_viewed":
            productsQuery = productsQuery.order("view_count", { ascending: false });
            break;
        case "newest":
        default:
            productsQuery = productsQuery.order("created_at", { ascending: false });
            break;
    }

    productsQuery = productsQuery.limit(limit);

    const { data, error } = await productsQuery;
    if (error) throw error;

    const products = (data || []) as unknown as ProductWithRelations[];
    const nextCursor = products.length > 0 ? products[products.length - 1].created_at : null;

    // Accurate count calculation
    const applyFilters = (q: any) => {
        let filtered = q.eq("is_active", true).eq("is_deleted", false);
        if (categoryIds.length === 1) filtered = filtered.eq("category_id", categoryIds[0]);
        else if (categoryIds.length > 1) filtered = filtered.in("category_id", categoryIds);
        if (genders.length > 0) filtered = filtered.overlaps("gender", genders);
        if (ageGroups.length > 0) filtered = filtered.overlaps("age_group", ageGroups);
        if (minPrice !== undefined) filtered = filtered.gte("base_price", minPrice);
        if (maxPrice !== undefined) filtered = filtered.lte("base_price", maxPrice);
        if (vendorId) filtered = filtered.eq("vendor_id", vendorId);
        if (searchQuery && searchQuery.trim()) {
            filtered = filtered.or(`name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,short_description.ilike.%${searchQuery}%`);
        }
        return filtered;
    };

    // 1. Single mode products
    const singleQuery = applyFilters(supabase.from("products").select("id", { count: "exact", head: true }).neq("listing_mode", "split_by_color"));
    const { count: singleCount } = await (includeOutOfStock ? singleQuery : singleQuery.gt("total_stock", 0));

    // 2. Color splits
    let splitQuery = supabase
        .from("product_colors")
        .select("id, products!inner(id)", { count: "exact", head: true })
        .eq("products.listing_mode", "split_by_color")
        .eq("products.is_active", true)
        .eq("products.is_deleted", false);

    if (categoryIds.length === 1) splitQuery = splitQuery.eq("products.category_id", categoryIds[0]);
    else if (categoryIds.length > 1) splitQuery = splitQuery.in("products.category_id", categoryIds);
    if (genders.length > 0) splitQuery = splitQuery.overlaps("products.gender", genders);
    if (ageGroups.length > 0) splitQuery = splitQuery.overlaps("products.age_group", ageGroups);
    if (minPrice !== undefined) splitQuery = splitQuery.gte("products.base_price", minPrice);
    if (maxPrice !== undefined) splitQuery = splitQuery.lte("products.base_price", maxPrice);
    if (vendorId) splitQuery = splitQuery.eq("products.vendor_id", vendorId);

    if (!includeOutOfStock) {
        splitQuery = splitQuery.gt("products.total_stock", 0);
    }

    const { count: splitCount } = await splitQuery;
    const totalCount = (singleCount || 0) + (splitCount || 0);

    return {
        products,
        totalCount,
        nextCursor,
    };
}

/**
 * Fetch related products for a given product
 * Priority: Same category > Same gender/age group > Popular in platform
 */
export async function getRelatedProducts(
    supabase: ReturnType<typeof createServerClient>,
    product: { id: string; category_id?: string; gender?: string[]; age_group?: string[] },
    limit = 10,
): Promise<ProductWithRelations[]> {
    let query = supabase
        .from("products")
        .select(`
            id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, listing_mode, total_stock,
            categories(id, name, slug), 
            product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
            product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)
        `)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .neq("id", product.id)
        .eq("product_variants.is_available", true)
        .filter("product_colors.is_deleted", "eq", false)
        .filter("product_colors.product_color_images.is_deleted", "eq", false)
        .gt("product_variants.stock_quantity", 0);

    // 1. Try to match by category
    if (product.category_id) {
        const { data: catMatches } = await query
            .eq("category_id", product.category_id)
            .order("view_count", { ascending: false })
            .limit(limit);
        
        if (catMatches && catMatches.length >= limit) {
            return catMatches as unknown as ProductWithRelations[];
        }
        
        // If not enough category matches, we'll combine with gender matches
    }

    // 2. Combine category matches with gender/age group matches
    let combinedQuery = query;
    const filterParts = [];
    
    if (product.category_id) filterParts.push(`category_id.eq.${product.category_id}`);
    if (Array.isArray(product.gender) && product.gender.length > 0) filterParts.push(`gender.overlaps.{${product.gender.join(",")}}`);
    
    if (filterParts.length > 0) {
        combinedQuery = combinedQuery.or(filterParts.join(","));
    }

    const { data } = await combinedQuery
        .order("view_count", { ascending: false })
        .limit(limit);

    return (data || []) as unknown as ProductWithRelations[];
}
