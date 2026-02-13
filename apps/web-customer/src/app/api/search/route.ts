import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@glanz/supabase-client";
import { formatProductsForListing } from "@/lib/product-utils";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q");

    if (!query || query.length < 2) {
        return NextResponse.json({ products: [], categories: [] });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // Search for matching products and categories in parallel
    const [productsResult, categoriesResult] = await Promise.all([
        supabase
            .from("products")
            .select(`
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
            .select("id, name, slug, image_url")
            .eq("is_active", true)
            .eq("is_deleted", false)
            .ilike("name", `%${query}%`)
            .limit(2),
    ]);

    if (productsResult.error) {
        return NextResponse.json({ error: productsResult.error.message }, { status: 500 });
    }

    const products = formatProductsForListing(productsResult.data || []).slice(0, 3);

    const categories = (categoriesResult.data || []).map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        image: c.image_url || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=400",
    }));

    return NextResponse.json({ products, categories });
}
