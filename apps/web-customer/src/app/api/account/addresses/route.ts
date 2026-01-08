/**
 * Addresses API Route
 * Handles GET (list) and POST (create) requests for addresses
 */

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

        const { data: addresses, error } = await supabase
            .from("addresses")
            .select("*")
            .eq("user_id", authUser.id)
            .eq("is_active", true)
            .order("is_default", { ascending: false })
            .order("created_at", { ascending: false });

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ addresses });
    } catch (error) {
        console.error("Addresses GET error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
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

        const body = await request.json();
        const { full_name, phone, address_line1, address_line2, landmark, city, state, pincode, country, type, is_default } = body;

        // If setting as default, unset other defaults first
        if (is_default) {
            await supabase.from("addresses").update({ is_default: false }).eq("user_id", authUser.id);
        }

        const { data: address, error } = await supabase
            .from("addresses")
            .insert({
                user_id: authUser.id,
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
                is_active: true,
            })
            .select()
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ address });
    } catch (error) {
        console.error("Addresses POST error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

