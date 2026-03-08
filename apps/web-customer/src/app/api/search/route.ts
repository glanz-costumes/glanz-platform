import { formatProductsForListing } from "@/lib/product-utils";
import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q");
    const raw = searchParams.get("raw") === "true";

    if (!query || query.length < 2) {
        return NextResponse.json({ products: [], categories: [] });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

    // Search for matching products and categories in parallel
    const [productsResult, categoriesResult] = await Promise.all([
        supabase
            .from("products")
            .select(raw ? `
                id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, rating_average, rating_count,
                categories(id, name, slug),
                product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)
            ` : `
                id, name, slug, primary_image_url, base_price, listing_mode, created_at,
                product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order))
            `)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .gt("total_stock", 0)
            .or(`name.ilike.%${query}%,description.ilike.%${query}%,short_description.ilike.%${query}%`)
            .order("created_at", { ascending: false })
            .limit(5),
        supabase
            .from("categories")
            .select("id, name, slug, image_url, description")
            .eq("is_active", true)
            .eq("is_deleted", false)
            .ilike("name", `%${query}%`)
            .limit(2),
    ]);

    if (productsResult.error) {
        return NextResponse.json({ error: productsResult.error.message }, { status: 500 });
    }

    const products = raw
        ? (productsResult.data || [])
        : formatProductsForListing(productsResult.data || []).slice(0, 3);

    const categories = (categoriesResult.data || []).map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        image: (c.image_url?.includes("unsplash.com") ? "" : c.image_url) || "",
        description: c.description,
    }));

    return NextResponse.json({ products, categories });
}
