/**
 * Address API Route (by ID)
 * Handles GET, PUT, and DELETE requests for a specific address
 */

import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { data: address, error } = await supabase
            .from("addresses")
            .select("*")
            .eq("id", id)
            .eq("user_id", authUser.id)
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        if (!address) {
            return NextResponse.json({ error: "Address not found" }, { status: 404 });
        }

        return NextResponse.json({ address });
    } catch (error) {
        console.error("Address GET error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();
        const { full_name, phone, address_line1, address_line2, landmark, city, state, pincode, country, type, is_default } = body;

        // If setting as default, unset other defaults first
        if (is_default) {
            await supabase.from("addresses").update({ is_default: false }).eq("user_id", authUser.id);
        }

        const { data: address, error } = await supabase
            .from("addresses")
            .update({
                full_name,
                phone,
                address_line1,
                address_line2: address_line2 || null,
                landmark: landmark || null,
                city,
                state,
                pincode,
                country: country || "India",
                type,
                is_default: is_default || false,
            })
            .eq("id", id)
            .eq("user_id", authUser.id)
            .select()
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ address });
    } catch (error) {
        console.error("Address PUT error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Soft delete by setting is_active to false
        const { error } = await supabase
            .from("addresses")
            .update({ is_active: false })
            .eq("id", id)
            .eq("user_id", authUser.id);

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Address DELETE error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

