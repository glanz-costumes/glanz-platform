/**
 * GET /api/vendors/[id]/pending-orders
 * Get pending orders (not yet settled) for a vendor with financial details
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getCachedAdmin } from "@/lib/auth-cache";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createAdminClient();
    // OPTIMIZED: Use cached auth (60s TTL) instead of verifying every time
    const auth = await getCachedAdmin(request, supabase);
    
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;

    // Get all pending orders (not yet in a settlement)
    const { data: pendingOrders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        total_amount,
        commission_amount,
        vendor_payable,
        payment_method_at_order_time,
        status,
        created_at,
        delivered_at,
        shipped_at
      `)
      .eq("vendor_id", id)
      .is("settlement_id", null)
      .eq("status", "delivered")
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("Orders fetch error:", ordersError);
      return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
    }

    // Calculate financial summary and enrich orders
    let vendorOwes = 0;
    let adminOwes = 0;
    const enrichedOrders = (pendingOrders || []).map((order) => {
      const isCOD = order.payment_method_at_order_time === "cod" || 
                    order.payment_method_at_order_time === "cash_on_delivery";
      
      const commissionAmount = parseFloat(order.commission_amount?.toString() || "0");
      const vendorPayable = parseFloat(order.vendor_payable?.toString() || "0");
      
      if (isCOD) {
        vendorOwes += commissionAmount;
      } else {
        adminOwes += vendorPayable;
      }

      return {
        ...order,
        is_cod: isCOD,
        settlement_amount: isCOD ? commissionAmount : -vendorPayable, // Negative means admin pays
        display_amount: isCOD ? commissionAmount : vendorPayable,
      };
    });

    const netAmount = vendorOwes - adminOwes;

    return NextResponse.json({
      orders: enrichedOrders,
      summary: {
        vendor_owes: vendorOwes,
        admin_owes: adminOwes,
        net_amount: netAmount,
        total_orders: enrichedOrders.length,
      },
    });
  } catch (error: any) {
    console.error("Vendor pending orders error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
