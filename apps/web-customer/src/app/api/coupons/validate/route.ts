import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/**
 * Coupon Validation API
 * POST /api/coupons/validate
 * Payload: { code, subtotal }
 */

export async function POST(request: NextRequest) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { code, subtotal } = await request.json();

        if (!code) {
            return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });
        }

        // Call the same RPC that the mobile app was calling directly
        const { data, error } = await supabase.rpc("validate_coupon", {
            p_code: code,
            p_subtotal: subtotal || 0,
        });

        if (error) throw error;

        return NextResponse.json(data);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
