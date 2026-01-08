import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q");

    if (!query || query.length < 2) {
        return NextResponse.json({ products: [], categories: [] });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
        },
    });

    // Search for matching products and categories in parallel
    const [productsResult, categoriesResult] = await Promise.all([
        supabase
            .from("products")
            .select("id, name, slug, primary_image_url, base_price")
            .eq("is_active", true)
            .eq("is_deleted", false)
            .gt("total_stock", 0)
            .or(`name.ilike.%${query}%,description.ilike.%${query}%,short_description.ilike.%${query}%`)
            .order("created_at", { ascending: false })
            .limit(3),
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

    const products = (productsResult.data || []).map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        image: p.primary_image_url || "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=400",
        price: p.base_price,
    }));

    const categories = (categoriesResult.data || []).map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        image: c.image_url || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=400",
    }));

    return NextResponse.json({ products, categories });
}
