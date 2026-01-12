/**
 * GET /api/vendors/[id]/financial
 * Get comprehensive vendor financial summary
 * Includes: collections, settlements, pending amounts, totals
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

    // 1. Get all pending orders (not yet in a settlement)
    const { data: pendingOrders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        id,
        total_amount,
        commission_amount,
        vendor_payable,
        payment_method_at_order_time,
        status
      `)
      .eq("vendor_id", id)
      .is("settlement_id", null)
      .eq("status", "delivered");

    if (ordersError) {
      console.error("Orders fetch error:", ordersError);
      return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
    }

    // 2. Calculate PENDING amounts
    let pendingVendorOwes = 0; // COD commission (vendor owes admin)
    let pendingAdminOwes = 0;  // Online vendor payable (admin owes vendor)
    let pendingOrdersCount = 0;

    (pendingOrders || []).forEach((order) => {
      const isCOD = order.payment_method_at_order_time === "cod" || 
                    order.payment_method_at_order_time === "cash_on_delivery";
      
      pendingOrdersCount++;
      
      if (isCOD) {
        pendingVendorOwes += parseFloat(order.commission_amount?.toString() || "0");
      } else {
        pendingAdminOwes += parseFloat(order.vendor_payable?.toString() || "0");
      }
    });

    // 3. Get all completed settlements for this vendor
    const { data: completedSettlements, error: settlementsError } = await supabase
      .from("settlements")
      .select(`
        id,
        net_settlement_amount,
        total_orders,
        settlement_status,
        settlement_date
      `)
      .eq("vendor_id", id)
      .eq("settlement_status", "completed");

    if (settlementsError) {
      console.error("Settlements fetch error:", settlementsError);
      return NextResponse.json({ error: "Failed to fetch settlements" }, { status: 500 });
    }

    // 4. Calculate settlement amounts
    // For settlements: positive net_settlement_amount = admin paid vendor (admin owes was settled)
    //                 negative net_settlement_amount = vendor paid admin (vendor owes was settled)
    let totalSettlementsPaidToVendor = 0; // Admin paid vendor (positive net amounts)
    let totalSettlementsCollectedFromVendor = 0; // Vendor paid admin (negative net amounts)
    let completedSettlementsCount = 0;

    (completedSettlements || []).forEach((settlement) => {
      const amount = parseFloat(settlement.net_settlement_amount?.toString() || "0");
      completedSettlementsCount++;
      
      if (amount > 0) {
        // Admin paid vendor
        totalSettlementsPaidToVendor += amount;
      } else if (amount < 0) {
        // Vendor paid admin (negative means vendor owes)
        totalSettlementsCollectedFromVendor += Math.abs(amount);
      }
    });

    // 5. Get total collections from vendor (from settlement_collections table)
    const { data: collections, error: collectionsError } = await supabase
      .from("settlement_collections")
      .select("collected_amount, total_amount, due_amount")
      .eq("vendor_id", id);

    if (collectionsError) {
      console.error("Collections fetch error:", collectionsError);
      // Don't fail if collections table doesn't exist or has no data
    }

    // 6. Calculate total collected from vendor
    const totalCollectedFromVendor = (collections || []).reduce(
      (sum, c) => sum + parseFloat(c.collected_amount?.toString() || "0"),
      0
    );

    // Get latest collection for current due amount
    const { data: latestCollectionData } = await supabase
      .from("settlement_collections")
      .select("due_amount, collected_at")
      .eq("vendor_id", id)
      .order("collected_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const currentDueFromVendor = latestCollectionData
      ? parseFloat(latestCollectionData.due_amount?.toString() || "0")
      : 0;

    // 7. Calculate comprehensive totals
    const totalVendorOwes = pendingVendorOwes + currentDueFromVendor; // Current pending + any remaining due
    const totalAdminOwes = pendingAdminOwes; // Only pending (settled amounts are already paid)
    const netAmount = totalVendorOwes - totalAdminOwes;

    // 8. Total amounts ever transacted
    const totalGivenByVendor = totalCollectedFromVendor + totalSettlementsCollectedFromVendor;
    const totalGivenByAdmin = totalSettlementsPaidToVendor;

    return NextResponse.json({
      // Pending amounts (from orders not yet settled)
      pending: {
        vendor_owes: pendingVendorOwes, // COD commission pending from vendor
        admin_owes: pendingAdminOwes,   // Vendor payable pending to vendor
        orders_count: pendingOrdersCount,
        net_amount: pendingVendorOwes - pendingAdminOwes,
      },
      
      // Collections (amounts manually collected from vendor)
      collections: {
        total_collected: totalCollectedFromVendor, // Total ever collected from vendor
        current_due: currentDueFromVendor,         // Current outstanding due from vendor
        transactions_count: collections?.length || 0,
      },
      
      // Settlements (completed settlements)
      settlements: {
        total_paid_to_vendor: totalSettlementsPaidToVendor,       // Admin paid vendor (completed)
        total_collected_from_vendor: totalSettlementsCollectedFromVendor, // Vendor paid admin (completed)
        completed_count: completedSettlementsCount,
      },
      
      // Overall totals
      totals: {
        vendor_owes_total: totalVendorOwes,      // Total vendor owes (pending + due)
        admin_owes_total: totalAdminOwes,        // Total admin owes (pending only)
        net_amount: netAmount,                   // Net: positive = vendor owes, negative = admin owes
        total_given_by_vendor: totalGivenByVendor, // Total amount vendor has ever given to admin
        total_given_by_admin: totalGivenByAdmin,   // Total amount admin has ever given to vendor
      },
      
      // Summary for quick view
      summary: {
        vendor_has_paid_total: totalGivenByVendor,
        admin_has_paid_total: totalGivenByAdmin,
        vendor_pending_amount: totalVendorOwes,
        admin_pending_amount: totalAdminOwes,
        net_balance: netAmount, // Positive = vendor owes admin, Negative = admin owes vendor
      }
    });
  } catch (error: any) {
    console.error("Vendor financial summary error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
