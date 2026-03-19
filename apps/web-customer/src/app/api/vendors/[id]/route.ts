import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/**
 * Vendor Details API
 * GET /api/vendors/[id]
 */

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { id } = await params;

        const { data: vendor, error } = await supabase
            .from("vendors")
            .select("id, store_name, shipping_charge, free_shipping_threshold, is_active")
            .eq("id", id)
            .single();

        if (error || !vendor) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        return NextResponse.json({ vendor });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
