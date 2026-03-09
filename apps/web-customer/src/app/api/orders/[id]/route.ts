/**
 * Order Detail API Route
 * Handles GET request for a single order
 */

import { createServerClient, getOrderById } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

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

        // Determine if invoice is available
        const billableStatuses = ["placed", "confirmed", "processing", "shipped", "delivered"];
        const isBillable = billableStatuses.includes(order.status?.toLowerCase());
        const invoiceUrl = isBillable ? `/api/orders/${orderId}/invoice` : null;

        return NextResponse.json({
            order: {
                ...order,
                order_items: orderItems || [],
                payments: payments || [],
                invoice_url: invoiceUrl,
            },
        });
    } catch (error: any) {
        console.error("Order GET error:", error);
        return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
    }
}

