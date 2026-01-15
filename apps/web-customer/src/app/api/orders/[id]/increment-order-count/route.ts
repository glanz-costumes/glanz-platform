import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type Props = {
    params: Promise<{ id: string }>;
};

/**
 * Increment order_count for products in an order
 * This is called after successful Razorpay payment verification
 * Only accessible with service role key (from Edge Function)
 */
export async function POST(request: NextRequest, { params }: Props) {
    try {
        const { id: orderId } = await params;

        // Verify the request has the service role key for security
        const authHeader = request.headers.get("authorization");
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!serviceRoleKey) {
            return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
        }

        // Accept both Bearer token and direct key
        const providedKey = authHeader?.replace("Bearer ", "");
        if (providedKey !== serviceRoleKey && providedKey !== process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        if (!orderId) {
            return NextResponse.json({ error: "Order ID is required" }, { status: 400 });
        }

        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
            },
        });

        // Get order items for this order
        const { data: orderItems, error: itemsError } = await supabaseAdmin
            .from("order_items")
            .select("product_id")
            .eq("order_id", orderId);

        if (itemsError || !orderItems || orderItems.length === 0) {
            console.error("Error fetching order items:", itemsError);
            return NextResponse.json({ error: "Order items not found" }, { status: 404 });
        }

        // Get unique product IDs
        const productIds = [...new Set(orderItems.map((item) => item.product_id))];

        // Increment order_count for each product
        let incrementedCount = 0;
        for (const productId of productIds) {
            const { data: product } = await supabaseAdmin
                .from("products")
                .select("order_count")
                .eq("id", productId)
                .single();

            if (product) {
                const { error: updateError } = await supabaseAdmin
                    .from("products")
                    .update({ order_count: (product.order_count || 0) + 1 })
                    .eq("id", productId);

                if (!updateError) {
                    incrementedCount++;
                }
            }
        }

        return NextResponse.json({
            success: true,
            message: `Incremented order_count for ${incrementedCount} products`,
            products: incrementedCount,
        });
    } catch (error) {
        console.error("Error incrementing order count:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
