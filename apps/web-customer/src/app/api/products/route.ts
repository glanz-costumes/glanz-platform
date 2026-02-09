import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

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
    const includeOutOfStock = searchParams.get("include_out_of_stock") === "true";
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const cursor = searchParams.get("cursor");
    const showDeals = searchParams.get("deals") === "true";
    const vendorId = searchParams.get("vendor_id");

    // Create Supabase client
    const cookieStore = await cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
        },
    });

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
    const productFields = `
        id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, 
        categories(id, name, slug), 
        product_variants${!includeOutOfStock ? "!inner" : ""}(id, stock_quantity, is_available, price, compare_at_price, color, size)
    `.replace(/\s+/g, ' ').trim();

    let selectQuery = productFields;

    if (showDeals) {
        selectQuery += ", promotions!inner(id)";
    }

    let query = supabase
        .from("products")
        .select(selectQuery, { count: "exact" })
        .eq("is_active", true)
        .eq("is_deleted", false);

    if (showDeals) {
        query = query.eq("promotions.is_active", true);
    }

    // Filter by stock at database level (strict variant check)
    if (!includeOutOfStock) {
        query = query.gt("product_variants.stock_quantity", 0).eq("product_variants.is_available", true);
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

    // Apply category filter
    if (categoryIds.length === 1) {
        query = query.eq("category_id", categoryIds[0]);
    } else if (categoryIds.length > 1) {
        query = query.in("category_id", categoryIds);
    }

    // Apply price filters
    if (minPrice) {
        query = query.gte("base_price", parseFloat(minPrice));
    }
    if (maxPrice) {
        query = query.lte("base_price", parseFloat(maxPrice));
    }
    
    // Apply vendor filter
    if (vendorId) {
        query = query.eq("vendor_id", vendorId);
    }

    // Apply pagination at database level
    if (cursor) {
        query = query.lt("created_at", cursor);
    }
    query = query.limit(limit);

    const { data: rawProducts, error, count } = await query;

    if (error) {
        return NextResponse.json({ error }, { status: 500 });
    }

    const products = (rawProducts || []) as unknown as ProductRow[];

    // Format products for frontend
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    interface ProductVariant {
        id: string;
        stock_quantity: number;
        is_available: boolean;
        price: number | null;
        compare_at_price: number | null;
        color: string | null;
        size: string | null;
    }

    interface ProductRow {
        id: string;
        name: string;
        base_price: number;
        compare_at_price: number | null;
        primary_image_url: string | null;
        image_urls: string[] | null;
        created_at: string;
        slug: string;
        categories: { name: string } | null;
        product_variants: ProductVariant[];
    }

    const formattedProducts = products.map((p: ProductRow) => {
        const variants = p.product_variants || [];
        const availableVariants = variants.filter((v: ProductVariant) => v.stock_quantity > 0 && v.is_available);
        const hasStock = availableVariants.length > 0;

        // Prepare single variant info if only one variant
        let singleVariant = undefined;
        if (availableVariants.length === 1) {
            const v = availableVariants[0];
            singleVariant = {
                id: v.id,
                price: v.price || p.base_price,
                originalPrice: v.compare_at_price || p.compare_at_price || undefined,
                color: v.color || undefined,
                size: v.size || undefined,
                stock: v.stock_quantity,
            };
        }

        return {
            id: p.id,
            name: p.name,
            price: p.base_price,
            originalPrice: p.compare_at_price || undefined,
            image:
                p.primary_image_url ||
                p.image_urls?.[0] ||
                "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
            category: p.categories?.name || undefined,
            slug: p.slug,
            isNew: new Date(p.created_at) > thirtyDaysAgo,
            inStock: hasStock,
            variantCount: availableVariants.length,
            singleVariant,
        };
    });

    return NextResponse.json({
        products: formattedProducts,
        totalCount: count || formattedProducts.length,
        nextCursor: formattedProducts.length > 0 ? products[products.length - 1].created_at : null,
    });
}
