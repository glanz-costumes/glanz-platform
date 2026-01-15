import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const VENDORS_PER_PAGE = 8;

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;

    // Parse query parameters
    const city = searchParams.get("city");
    const state = searchParams.get("state");
    const search = searchParams.get("search");
    const limit = parseInt(searchParams.get("limit") || VENDORS_PER_PAGE.toString(), 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    // Create Supabase client
    const cookieStore = await cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
        },
    });

    // Build vendors query with count for pagination
    let vendorsQuery = supabase
        .from("vendors")
        .select("*", { count: "exact" })
        .eq("status", "active")
        .order("rating_average", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

    // Apply filters
    if (city) {
        vendorsQuery = vendorsQuery.eq("city", city);
    }
    if (state) {
        vendorsQuery = vendorsQuery.eq("state", state);
    }
    if (search && search.trim()) {
        vendorsQuery = vendorsQuery.or(
            `store_name.ilike.%${search}%,business_name.ilike.%${search}%,description.ilike.%${search}%,city.ilike.%${search}%,state.ilike.%${search}%`
        );
    }

    // Apply pagination
    vendorsQuery = vendorsQuery.range(offset, offset + limit - 1);

    const { data: vendors, error, count } = await vendorsQuery;

    if (error) {
        console.error("Error fetching vendors:", error);
        return NextResponse.json({ error: "Failed to fetch vendors" }, { status: 500 });
    }

    return NextResponse.json({
        vendors: vendors || [],
        totalCount: count || 0,
    });
}
