import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        const cookieStore = await cookies();
        const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options);
                    });
                },
            },
        });

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "8");
        const offset = (page - 1) * limit;

        const { data: wishlistItems, error } = await supabase
            .from("wishlists")
            .select(`
                *,
                product:products(
                    *,
                    product_colors(
                        id,
                        color_name,
                        product_color_images(image_url, sort_order)
                    )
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

        // Transform to match UI expectations with proper image resolution
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const items = wishlistItems.map((dbItem: any) => {
            const product = dbItem.product;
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
                                 "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop";
            
            const colorName = colorId && product.product_colors
                ? (product as any).product_colors.find((c: any) => c.id === colorId)?.color_name
                : undefined;

            return {
                id: `${dbItem.product_id}-${colorId || "default"}`,
                productId: dbItem.product_id,
                name: product.name,
                price: product.base_price,
                originalPrice: product.compare_at_price,
                image: resolvedImage || "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
                slug: product.slug,
                colorId: colorId || undefined,
                colorName: colorName,
                inStock: product.total_stock > 0,
                synced: true,
            };
        });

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
