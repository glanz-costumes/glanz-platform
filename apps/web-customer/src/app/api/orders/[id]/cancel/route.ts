import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/**
 * Order Cancellation API
 * POST /api/orders/[id]/cancel
 */

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { id: orderId } = await params;

        // Fetch order to verify ownership and state
        const { data: order, error } = await supabase
            .from("orders")
            .select("id, status, customer_id")
            .eq("id", orderId)
            .eq("customer_id", user.id)
            .single();

        if (error || !order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        const allowedStatuses = ["pending", "placed", "confirmed"];
        const currentStatus = order.status.toLowerCase();

        if (!allowedStatuses.includes(currentStatus)) {
            return NextResponse.json({
                error: `Order cannot be cancelled in its current state: ${currentStatus}`
            }, { status: 400 });
        }

        // Perform cancellation
        const { error: updateError } = await supabase
            .from("orders")
            .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
            .eq("id", orderId);

        if (updateError) throw updateError;

        return NextResponse.json({ success: true, message: "Order cancelled successfully" });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
