import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

type Props = {
    params: Promise<{ slug: string }>;
};

export async function POST(request: NextRequest, { params }: Props) {
    try {
        const { slug } = await params;

        if (!slug) {
            return NextResponse.json({ error: "Product slug is required" }, { status: 400 });
        }

        // Use admin client to bypass RLS for updating view count
        const supabase = createAdminClient();

        // Get product by slug and current view count
        const { data: product, error: fetchError } = await supabase
            .from("products")
            .select("id, view_count")
            .eq("slug", slug)
            .single();

        if (fetchError || !product) {
            // Product not found or error - fail silently for view tracking
            console.error("Error fetching product for view tracking:", fetchError);
            return NextResponse.json({ success: false, reason: "product_not_found" });
        }

        // Increment view count
        const currentViewCount = product.view_count ?? 0;
        const newViewCount = currentViewCount + 1;

        const { error: updateError } = await supabase
            .from("products")
            .update({ view_count: newViewCount })
            .eq("id", product.id);

        if (updateError) {
            console.error("Error incrementing view count:", updateError);
            return NextResponse.json({ success: false, reason: "update_failed" });
        }

        return NextResponse.json({ success: true, view_count: newViewCount });
    } catch (error) {
        console.error("View tracking error:", error);
        return NextResponse.json({ success: false, reason: "server_error" });
    }
}
