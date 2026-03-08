import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Batch validate products availability
 * POST /api/products/validate
 * Body: { ids: string[] }
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { ids } = body;

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return NextResponse.json({ products: [] });
        }

        const supabase = createServerClient(await cookies(), request.headers.get("authorization"));

        // Fetch product status for the given IDs
        // We only care if it's NOT deleted and IS active
        const { data: products, error } = await supabase
            .from("products")
            .select("id, is_active, is_deleted, slug")
            .in("id", ids);

        if (error) {
            console.error("Batch validation error:", error);
            return NextResponse.json({ error: "Failed to validate products" }, { status: 500 });
        }

        // Map response to a more useful format for the frontend
        // If a product ID wasn't found, it's considered deleted/unavailable
        const validationMap = (products || []).reduce((acc, p) => {
            acc[p.id] = {
                id: p.id,
                isValid: p.is_active && !p.is_deleted,
                isDeleted: p.is_deleted,
                isActive: p.is_active,
                slug: p.slug
            };
            return acc;
        }, {} as Record<string, any>);

        return NextResponse.json({ products: validationMap });
    } catch (error) {
        console.error("Batch validation error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
