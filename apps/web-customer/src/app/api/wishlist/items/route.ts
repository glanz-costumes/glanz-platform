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
            .select("*, product:products(*)")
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

        // Transform to match UI expectations (consistent with store format where possible, though store uses 'WishlistItem')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const items = wishlistItems.map((dbItem: any) => ({
            id: dbItem.product_id,
            productId: dbItem.product_id,
            name: dbItem.product.name,
            price: dbItem.product.base_price,
            originalPrice: dbItem.product.compare_at_price,
            image: dbItem.product.primary_image_url || dbItem.product.image_urls?.[0],
            slug: dbItem.product.slug,
            inStock: dbItem.product.total_stock > 0,
            synced: true,
        }));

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
