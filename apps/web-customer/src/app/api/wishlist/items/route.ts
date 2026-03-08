import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "8");
        const raw = searchParams.get("raw") === "true";
        const offset = (page - 1) * limit;

        const { data: wishlistItems, error } = await supabase
            .from("wishlists")
            .select(`
                *,
                product:products(
                    id, name, slug, base_price, compare_at_price, 
                    primary_image_url, image_urls, created_at, 
                    rating_average, rating_count,
                    categories(id, name, slug),
                    product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                    product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)
                )
            `)
            .eq("user_id", authUser.id)
            .order("created_at", { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) {
            console.error("Error fetching wishlist:", error);
            return NextResponse.json({ error: "Failed to fetch wishlist" }, { status: 500 });
        }

        if (!wishlistItems) {
            return NextResponse.json({ items: [], page, limit, hasMore: false });
        }

        if (raw) {
            // Return raw product data for mobile app
            const products = wishlistItems
                .map((item: any) => item.product)
                .filter(Boolean);

            return NextResponse.json({
                items: products,
                page,
                limit,
                hasMore: products.length === limit,
            });
        }

        // Transform to match UI expectations with proper image resolution
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const items = wishlistItems.map((dbItem: any) => {
            const product = dbItem.product;
            if (!product) return null;

            const colorId = dbItem.product_color_id;

            // Resolve image: color-specific > primary > first image_url
            const currentColor = colorId && product.product_colors
                ? product.product_colors.find((c: any) => c.id === colorId)
                : null;

            const firstColorWithImage = !currentColor && product.product_colors
                ? product.product_colors.find((c: any) => c.product_color_images && c.product_color_images.length > 0)
                : null;

            const resolvedImage = currentColor?.product_color_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.image_url ||
                firstColorWithImage?.product_color_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.image_url ||
                product.primary_image_url ||
                product.image_urls?.[0] ||
                "";

            const colorName = colorId && product.product_colors
                ? (product as any).product_colors.find((c: any) => c.id === colorId)?.color_name
                : undefined;

            return {
                id: `${dbItem.product_id}-${colorId || "default"}`,
                productId: dbItem.product_id,
                name: product.name,
                price: product.base_price,
                originalPrice: product.compare_at_price,
                image: resolvedImage || "",
                slug: product.slug,
                colorId: colorId || undefined,
                colorName: colorName,
                inStock: (product.product_variants?.reduce((acc: number, v: any) => acc + v.stock_quantity, 0) || 0) > 0,
                synced: true,
            };
        }).filter(Boolean);

        return NextResponse.json({
            items,
            page,
            limit,
            hasMore: items.length === limit,
        });
    } catch (error: unknown) {
        console.error("Wishlist API error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal server error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();
        const { productId, colorId } = body;

        if (!productId) {
            return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
        }

        const { error } = await supabase.from("wishlists").insert({
            user_id: authUser.id,
            product_id: productId,
            product_color_id: colorId,
        });

        if (error) {
            console.error("Error adding to wishlist:", error);
            return NextResponse.json({ error: "Failed to add to wishlist" }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        console.error("Wishlist POST error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal server error" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const productId = searchParams.get("productId");
        const colorId = searchParams.get("colorId");

        if (!productId) {
            return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
        }

        const query = supabase
            .from("wishlists")
            .delete()
            .eq("user_id", authUser.id)
            .eq("product_id", productId);

        if (colorId) {
            query.eq("product_color_id", colorId);
        } else {
            query.is("product_color_id", null);
        }

        const { error } = await query;

        if (error) {
            console.error("Error removing from wishlist:", error);
            return NextResponse.json({ error: "Failed to remove from wishlist" }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        console.error("Wishlist DELETE error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal server error" }, { status: 500 });
    }
}
