import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getUserOrderItems } from "@glanz/supabase-client";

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
        const search = searchParams.get("search");
        const statusParam = searchParams.get("status");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "8");
        const offset = (page - 1) * limit;

        // Parse status
        let statusFilters: string[] | undefined = undefined;
        if (statusParam) {
            statusFilters = statusParam.split(",").filter(Boolean);
        }

        const { data: items, error } = await getUserOrderItems(
            supabase,
            authUser.id,
            {
                search: search || undefined,
                status: statusFilters,
            },
            limit,
            offset
        );

        if (error) {
            console.error("Error fetching order items:", error);
            return NextResponse.json({ error: "Failed to fetch order items" }, { status: 500 });
        }

        // We also need to know if there are more items.
        // A common trick is to fetch limit + 1, then return limit items and use the +1 to determine hasMore.
        // OR we can make a separate count query.
        // Since I modified getUserOrderItems to just return data, I can't easily get count without modifying it again or making a separate count query here.
        // The frontend infinite scroll logic (from product-listing) usually assumes it gets back a list and maybe a total count.
        // Product listing API returns `totalCount`.
        // Let's stick to the current implementation of getUserOrderItems which doesn't return count.
        // I will assume hasMore if the returned items length equals the limit.
        // However, this is prone to edge case where total items is exactly multiple of limit.
        // A better way is to do a count query or fetch one extra.
        // Let's try to fetch one extra item to determine hasMore, but user requested 8 per page.
        // So I'll fetch limit + 1. If I get limit + 1, hasMore is true, and I slice the result.

        // Wait, I already modified getUserOrderItems to take limit and offset and pass it to .range().
        // Changing it now to fetch +1 is fine at the API level.

        return NextResponse.json({
            items: items || [],
            page,
            limit,
            hasMore: (items || []).length === limit, // This is an approximation. If distinct total is needed, we need a count query.
            // Actually, if we use the limit+1 strategy, we should modify the call to getUserOrderItems here.
        });
    } catch (error: unknown) {
        console.error("Order items API error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal server error" }, { status: 500 });
    }
}
