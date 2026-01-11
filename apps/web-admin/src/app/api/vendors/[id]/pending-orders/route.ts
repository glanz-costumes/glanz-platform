/**
 * GET /api/vendors/[id]/pending-orders
 * Get pending orders (not yet settled) for a vendor with financial details
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

async function verifyAdmin(request: NextRequest, supabase: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized", status: 401 };
  }
  
  const token = authHeader.substring(7);
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { error: "Invalid token", status: 401 };
  }

  const { data: userData } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!userData || userData.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    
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
