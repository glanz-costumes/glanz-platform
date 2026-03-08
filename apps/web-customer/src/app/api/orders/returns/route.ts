import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/**
 * Returns API
 * Handles POST (submit return) and GET (list returns)
 */

export async function POST(request: NextRequest) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await request.json();
        const { order_id, order_item_id, request_type, reason, details } = body;

        const { data, error } = await supabase
            .from("return_requests")
            .insert({
                order_id,
                order_item_id,
                user_id: user.id,
                request_type,
                reason,
                details: details || null,
                status: "requested"
            })
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ success: true, request: data });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { searchParams } = new URL(request.url);
        const orderId = searchParams.get("order_id");

        let query = supabase.from("return_requests").select();

        if (orderId) {
            query = query.eq("order_id", orderId);
        } else {
            query = query.eq("user_id", user.id);
        }

        const { data, error } = await query.order("created_at", { ascending: false });

        if (error) throw error;

        return NextResponse.json({ success: true, requests: data });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
