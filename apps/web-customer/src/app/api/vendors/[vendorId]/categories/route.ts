import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

type Props = {
    params: Promise<{ vendorId: string }>;
};

export async function GET(request: NextRequest, { params }: Props) {
    const { vendorId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const offset = parseInt(searchParams.get("offset") || "0", 10);
    const limit = parseInt(searchParams.get("limit") || "8", 10);

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // First get all product category IDs for this vendor
    const { data: productCategories } = await supabase
        .from("products")
        .select("category_id")
        .eq("vendor_id", vendorId)
        .eq("is_active", true)
        .eq("is_deleted", false);

    const categoryIds = Array.from(new Set((productCategories || []).map((p) => p.category_id).filter(Boolean)));

    if (categoryIds.length === 0) {
        return NextResponse.json({ categories: [], hasMore: false });
    }

    // Get paginated categories
    const { data: categories, error } = await supabase
        .from("categories")
        .select("id, name, slug, image_url, description, is_active, is_deleted, created_at, updated_at")
        .in("id", categoryIds)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .range(offset, offset + limit - 1);

    if (error) {
        console.error("Error fetching categories:", error);
        return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
    }

    const formattedCategories = (categories || []).map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        image_url:
            cat.image_url ||
            "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
        description: cat.description || undefined,
        is_active: cat.is_active ?? true,
        is_deleted: cat.is_deleted ?? false,
        created_at: cat.created_at || new Date().toISOString(),
        updated_at: cat.updated_at || new Date().toISOString(),
    }));

    return NextResponse.json({
        categories: formattedCategories,
        hasMore: categories && categories.length >= limit,
    });
}
