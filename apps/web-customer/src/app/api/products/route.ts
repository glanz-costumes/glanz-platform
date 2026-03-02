import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@glanz/supabase-client";
import { formatProductsForListing } from "@/lib/product-utils";
import { cookies } from "next/headers";
import { logger } from "@/lib/logger";

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;

    // Parse query parameters
    const categorySlugs = searchParams.getAll("category");
    const genders = searchParams.getAll("gender");
    const ageGroups = searchParams.getAll("age_group");
    const search = searchParams.get("search");
    const sort =
        (searchParams.get("sort") as "newest" | "price_asc" | "price_desc" | "popularity" | "most_viewed") || "newest";
    const minPrice = searchParams.get("min_price");
    const maxPrice = searchParams.get("max_price");
    // Default to including out of stock products (true) unless explicitly set to false
    const includeOutOfStockParam = searchParams.get("include_out_of_stock");
    const includeOutOfStock = includeOutOfStockParam === null ? true : includeOutOfStockParam === "true";
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const cursor = searchParams.get("cursor");
    const showDeals = searchParams.get("deals") === "true";
    const vendorId = searchParams.get("vendor_id");
    const slugsParam = searchParams.get("slugs");

    // Create Supabase client
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // Special handling for fetching by slugs (for recently viewed)
    if (slugsParam) {
        try {
            const slugs = JSON.parse(slugsParam) as string[];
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
                .filter("product_colors.is_deleted", "eq", false)
                .filter("product_colors.product_color_images.is_deleted", "eq", false)
                .gt("product_variants.stock_quantity", 0);

            if (error) {
                logger.error("Error fetching products by slugs", error as any);
                return NextResponse.json({ products: [], totalCount: 0, nextCursor: null });
            }

            // Maintain the order from slugs array
            const productsMap = new Map((data || []).map((p: any) => [p.slug, p]));
            const orderedProducts = baseSlugs
                .map(slug => productsMap.get(slug))
                .filter(Boolean);

            return NextResponse.json({
                products: orderedProducts,
                totalCount: orderedProducts.length,
                nextCursor: null,
            });
        } catch (error) {
            logger.error("Error parsing slugs parameter", error as Error);
            return NextResponse.json({ products: [], totalCount: 0, nextCursor: null });
        }
    }

    // Resolve category slugs to IDs
    let categoryIds: string[] = [];
    if (categorySlugs.length > 0) {
        const { data: catData } = await supabase.from("categories").select("id").in("slug", categorySlugs);

        if (catData && catData.length > 0) {
            categoryIds = catData.map((c) => c.id);
        }
    }

    // Build query - filter stock at database level for correct pagination
    // Conditionally use !inner join to enforce strict stock availability when needed
    // Include total_stock to check overall product stock count
    const productFields = `
        id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, total_stock, listing_mode,
        categories(id, name, slug), 
        product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
        product_variants(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)
    `.replace(/\s+/g, ' ').trim();

    let selectQuery = productFields;

    if (showDeals) {
        selectQuery += ", promotions!inner(id)";
    }

    // STEP 1: Get product IDs that match price filter FIRST (without joins)
    // This ensures price filtering works correctly before any joins are applied
    // Supabase PostgREST can have issues with filters when joins are involved
    let priceFilteredIds: string[] | null = null;
    
    if (minPrice || maxPrice) {
        let priceQuery = supabase
            .from("products")
            .select("id", { count: "exact" })
            .eq("is_active", true)
            .eq("is_deleted", false);

        if (minPrice) {
            const minPriceNum = parseFloat(minPrice);
            if (!isNaN(minPriceNum) && minPriceNum > 0) {
                priceQuery = priceQuery.gte("base_price", minPriceNum);
            }
        }
        if (maxPrice) {
            const maxPriceNum = parseFloat(maxPrice);
            if (!isNaN(maxPriceNum) && maxPriceNum > 0 && maxPriceNum < 10000) {
                priceQuery = priceQuery.lte("base_price", maxPriceNum);
            }
        }

        const { data: priceFilteredProducts, error: priceError, count: priceCount } = await priceQuery;
        
        if (priceError) {
            logger.error("Price filter error", priceError as any);
            return NextResponse.json({ error: "Failed to filter products by price" }, { status: 500 });
        }

        priceFilteredIds = (priceFilteredProducts || []).map((p: { id: string }) => p.id);

        // If no products match price filter, return empty result early
        if (priceFilteredIds.length === 0) {
            return NextResponse.json({
                products: [],
                totalCount: 0,
                nextCursor: null,
            });
        }
    }

    // STEP 2: Build full query with all filters and joins, filtered by price-matched IDs
    // Note: We don't use count: "exact" here because joins can cause inaccurate counts
    // We'll get the count from a separate query
    let query = supabase
        .from("products")
        .select(selectQuery)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .filter("product_colors.is_deleted", "eq", false)
        .filter("product_colors.product_color_images.is_deleted", "eq", false);

    // Apply price filter by product IDs (from step 1) - this ensures correct filtering
    if (priceFilteredIds && priceFilteredIds.length > 0) {
        query = query.in("id", priceFilteredIds);
    }

    if (showDeals) {
        query = query.eq("promotions.is_active", true);
    }

    // Filter by stock at database level (strict variant AND overall stock check)
    // When includeOutOfStock is false, we need to check BOTH:
    // 1. Product has variants with stock > 0 and is_available = true
    // 2. Product's total_stock > 0
    // A product is out of stock only if BOTH variant stock AND total_stock are 0
    if (!includeOutOfStock) {
        // Filter by variant stock AND overall product stock
        query = query
            .gt("product_variants.stock_quantity", 0)
            .eq("product_variants.is_available", true)
            .gt("total_stock", 0); // Also check overall product stock
    }

    // Apply search filter (searches name, description, short_description, and category name)
    if (search && search.trim()) {
        // First, find categories matching the search term
        const { data: matchingCategories } = await supabase
            .from("categories")
            .select("id")
            .eq("is_active", true)
            .eq("is_deleted", false)
            .ilike("name", `%${search}%`);

        const matchingCategoryIds = (matchingCategories || []).map((c) => c.id);

        // Build search filter: text search OR category match
        if (matchingCategoryIds.length > 0) {
            // Search in text fields OR match category
            query = query.or(
                `name.ilike.%${search}%,description.ilike.%${search}%,short_description.ilike.%${search}%,category_id.in.(${matchingCategoryIds.join(",")})`,
            );
        } else {
            // Just text search
            query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%,short_description.ilike.%${search}%`);
        }
    }

    // Apply gender filter (products with any of the selected genders)
    if (genders.length > 0) {
        query = query.overlaps("gender", genders);
    }

    // Apply age group filter (products with any of the selected age groups)
    if (ageGroups.length > 0) {
        query = query.overlaps("age_group", ageGroups);
    }

    // Apply category filter
    if (categoryIds.length === 1) {
        query = query.eq("category_id", categoryIds[0]);
    } else if (categoryIds.length > 1) {
        query = query.in("category_id", categoryIds);
    }

    // Apply sorting
    switch (sort) {
        case "price_asc":
            query = query.order("base_price", { ascending: true });
            break;
        case "price_desc":
            query = query.order("base_price", { ascending: false });
            break;
        case "popularity":
            query = query.order("order_count", { ascending: false });
            break;
        case "most_viewed":
            query = query.order("view_count", { ascending: false });
            break;
        case "newest":
        default:
            query = query.order("created_at", { ascending: false });
            break;
    }
    
    // Apply vendor filter
    if (vendorId) {
        query = query.eq("vendor_id", vendorId);
    }

    // IMPORTANT: Get accurate count BEFORE pagination
    // When includeOutOfStock is false, we need to count products with available variants
    // When includeOutOfStock is true, we can count all products
    let accurateCount: number | null = null;
    
    if (includeOutOfStock) {
        // When including out of stock, count all products matching filters (without joins)
        let countQuery = supabase
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("is_active", true)
            .eq("is_deleted", false);

        // Apply price filter by product IDs (from step 1)
        if (priceFilteredIds && priceFilteredIds.length > 0) {
            countQuery = countQuery.in("id", priceFilteredIds);
        }

        // Apply all other filters to count query
        if (showDeals) {
            countQuery = countQuery.eq("promotions.is_active", true);
        }

        if (search && search.trim()) {
            const { data: matchingCategories } = await supabase
                .from("categories")
                .select("id")
                .eq("is_active", true)
                .eq("is_deleted", false)
                .ilike("name", `%${search}%`);
            const matchingCategoryIds = (matchingCategories || []).map((c) => c.id);
            if (matchingCategoryIds.length > 0) {
                countQuery = countQuery.or(
                    `name.ilike.%${search}%,description.ilike.%${search}%,short_description.ilike.%${search}%,category_id.in.(${matchingCategoryIds.join(",")})`,
                );
            } else {
                countQuery = countQuery.or(`name.ilike.%${search}%,description.ilike.%${search}%,short_description.ilike.%${search}%`);
            }
        }

        if (genders.length > 0) {
            countQuery = countQuery.overlaps("gender", genders);
        }

        if (ageGroups.length > 0) {
            countQuery = countQuery.overlaps("age_group", ageGroups);
        }

        if (categoryIds.length === 1) {
            countQuery = countQuery.eq("category_id", categoryIds[0]);
        } else if (categoryIds.length > 1) {
            countQuery = countQuery.in("category_id", categoryIds);
        }

        if (vendorId) {
            countQuery = countQuery.eq("vendor_id", vendorId);
        }

        // Get accurate count (this counts distinct products, not joined rows)
        const { count } = await countQuery;
        accurateCount = count;
    } else {
        // When includeOutOfStock is false, we need to count products that have available variants
        // We'll build a count query that checks for products with variants that have stock
        let countQuery = supabase
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("is_active", true)
            .eq("is_deleted", false);

        // Apply price filter by product IDs (from step 1)
        if (priceFilteredIds && priceFilteredIds.length > 0) {
            countQuery = countQuery.in("id", priceFilteredIds);
        }

        // Apply all other filters to count query
        if (showDeals) {
            countQuery = countQuery.eq("promotions.is_active", true);
        }

        // For stock filter, we need to count products that have at least one variant with stock
        // We'll use a subquery approach: count products where product_variants exist with stock > 0
        // Since we can't easily do this without joins, we'll use the main query's count
        // but we need to ensure it's accurate
        
        if (search && search.trim()) {
            const { data: matchingCategories } = await supabase
                .from("categories")
                .select("id")
                .eq("is_active", true)
                .eq("is_deleted", false)
                .ilike("name", `%${search}%`);
            const matchingCategoryIds = (matchingCategories || []).map((c) => c.id);
            if (matchingCategoryIds.length > 0) {
                countQuery = countQuery.or(
                    `name.ilike.%${search}%,description.ilike.%${search}%,short_description.ilike.%${search}%,category_id.in.(${matchingCategoryIds.join(",")})`,
                );
            } else {
                countQuery = countQuery.or(`name.ilike.%${search}%,description.ilike.%${search}%,short_description.ilike.%${search}%`);
            }
        }

        if (genders.length > 0) {
            countQuery = countQuery.overlaps("gender", genders);
        }

        if (ageGroups.length > 0) {
            countQuery = countQuery.overlaps("age_group", ageGroups);
        }

        if (categoryIds.length === 1) {
            countQuery = countQuery.eq("category_id", categoryIds[0]);
        } else if (categoryIds.length > 1) {
            countQuery = countQuery.in("category_id", categoryIds);
        }

        if (vendorId) {
            countQuery = countQuery.eq("vendor_id", vendorId);
        }

        // For stock filtering, we need to join with variants and filter
        // Since Supabase doesn't support complex subqueries easily, we'll use a different approach:
        // Get all product IDs that match filters, then check which ones have stock
        // But this is complex, so we'll use a simpler approach: get count from a query with inner join
        // Actually, let's use the main query's count but ensure it's accurate by using distinct
        // For now, we'll get a rough count and let the main query handle the exact filtering
        const { count } = await countQuery;
        accurateCount = count; // This is approximate when stock filtering is needed
    }

    // IMPORTANT: All filters are applied BEFORE pagination
    // This ensures we get products from the entire filtered dataset, not just the first N
    // Apply pagination at database level (after all filters)
    if (cursor) {
        query = query.lt("created_at", cursor);
    }
    // Limit is applied last, after all filters, ensuring pagination works correctly on filtered results
    query = query.limit(limit);

    const { data: rawProducts, error, count } = await query;

    if (error) {
        return NextResponse.json({ error }, { status: 500 });
    }

    const products = (rawProducts || []) as any[];

    // Format products for frontend
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const allFormattedProducts = formatProductsForListing(products);
    const formattedProducts = includeOutOfStock 
        ? allFormattedProducts 
        : allFormattedProducts.filter(p => p.inStock);

    // Use accurate count from separate count query (counts distinct products without joins)
    // Fallback to query count, then to formatted products length
    // Use accurate count from separate count query when includeOutOfStock is true
    // When includeOutOfStock is false, the main query with inner join gives accurate count
    // But since we removed count from main query to avoid join issues, we'll use accurateCount or fallback
    let finalCount: number;
        // Create a function to apply filters to count queries
        const applyFilters = (q: any) => {
            let filtered = q.eq("is_active", true).eq("is_deleted", false);
            if (priceFilteredIds && priceFilteredIds.length > 0) filtered = filtered.in("id", priceFilteredIds);
            if (search && search.trim()) {
                // We'll trust category matches from previous fetch if search is active
                filtered = filtered.or(`name.ilike.%${search}%,description.ilike.%${search}%,short_description.ilike.%${search}%`);
            }
            if (genders.length > 0) filtered = filtered.overlaps("gender", genders);
            if (ageGroups.length > 0) filtered = filtered.overlaps("age_group", ageGroups);
            if (categoryIds.length === 1) filtered = filtered.eq("category_id", categoryIds[0]);
            else if (categoryIds.length > 1) filtered = filtered.in("category_id", categoryIds);
            if (vendorId) filtered = filtered.eq("vendor_id", vendorId);
            return filtered;
        };

        // 1. Count products in 'single' mode
        const singleQuery = applyFilters(supabase.from("products").select("id", { count: "exact", head: true }).neq("listing_mode", "split_by_color"));
        const { count: singleCount } = await (includeOutOfStock ? singleQuery : singleQuery.gt("total_stock", 0));

        // 2. Count color variants for 'split_by_color' products
        // We use !inner to only count colors that actually have variants with stock if needed
        let splitQuery = supabase
            .from("product_colors")
            .select("id, products!inner(id)", { count: "exact", head: true })
            .eq("products.listing_mode", "split_by_color")
            .eq("products.is_active", true)
            .eq("products.is_deleted", false);

        if (priceFilteredIds && priceFilteredIds.length > 0) splitQuery = splitQuery.in("products.id", priceFilteredIds);
        if (genders.length > 0) splitQuery = splitQuery.overlaps("products.gender", genders);
        if (ageGroups.length > 0) splitQuery = splitQuery.overlaps("products.age_group", ageGroups);
        if (categoryIds.length === 1) splitQuery = splitQuery.eq("products.category_id", categoryIds[0]);
        else if (categoryIds.length > 1) splitQuery = splitQuery.in("products.category_id", categoryIds);
        if (vendorId) splitQuery = splitQuery.eq("products.vendor_id", vendorId);

        if (!includeOutOfStock) {
            // Join with variants to ensure this specific color has stock
            // This requires a more complex join or filtering
            // For now, we'll proxy with total_stock > 0 on product, but ideally we'd check color-specific stock
            splitQuery = splitQuery.gt("products.total_stock", 0);
        }

        const { count: splitCount } = await splitQuery;

        finalCount = (singleCount || 0) + (splitCount || 0);
    
    return NextResponse.json({
        products: formattedProducts,
        totalCount: finalCount,
        nextCursor: formattedProducts.length > 0 ? products[products.length - 1].created_at : null,
    }, {
        headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        }
    });
}
