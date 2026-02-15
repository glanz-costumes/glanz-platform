/**
 * Order Detail API Route
 * Handles GET request for a single order
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getOrderById } from "@glanz/supabase-client";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

        const { id: orderId } = await params;

        const { data: order, error } = await getOrderById(supabase, orderId);

        if (error || !order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Verify order belongs to user
        if (order.customer_id !== authUser.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        // Get order items with product and variant data for proper image resolution
        const { data: orderItems } = await supabase
            .from("order_items")
            .select(`
                *,
                product:products(
                    id,
                    name,
                    slug,
                    image_urls,
                    primary_image_url,
                    product_colors(
                        color_name,
                        product_color_images(image_url, sort_order)
                    )
                ),
                variant:product_variants(
                    id,
                    color,
                    image_url
                )
            `)
            .eq("order_id", orderId);

        // Get payments
        const { data: payments } = await supabase.from("payments").select("*").eq("order_id", orderId);

        return NextResponse.json({
            order: {
                ...order,
                order_items: orderItems || [],
                payments: payments || [],
            },
        });
    } catch (error: any) {
        console.error("Order GET error:", error);
        return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
    }
}

