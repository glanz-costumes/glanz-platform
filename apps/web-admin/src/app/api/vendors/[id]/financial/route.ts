/**
 * GET /api/vendors/[id]/financial
 * Get comprehensive vendor financial summary.
 * Single money flow: Customer → Admin (Razorpay) → Admin pays Vendor.
 * vendor_owes = commission to collect from vendor (legacy COD only).
 * admin_owes = vendor payable (admin pays vendor); this is the main flow for Razorpay orders.
 * Includes: collections, settlements, settlement pending, vendor payable, commission collected, totals.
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

    // 0. Order stats (all-time): total orders, revenue, commission
    const { count: orderCount } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("vendor_id", id);

    const { data: orderRows } = await supabase
      .from("orders")
      .select("total_amount, commission_amount")
      .eq("vendor_id", id)
      .limit(10000);

    const totalOrders = orderCount ?? 0;
    const totalRevenue = (orderRows || []).reduce((s, o) => s + parseFloat(String(o.total_amount || "0")), 0);
    const totalCommission = (orderRows || []).reduce((s, o) => s + parseFloat(String(o.commission_amount || "0")), 0);
    
    // Get date range from query parameters
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("from"); // ISO date string
    const dateTo = searchParams.get("to"); // ISO date string
    
    // Parse dates if provided
    let fromDate: Date | null = null;
    let toDate: Date | null = null;
    
    if (dateFrom) {
      fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0); // Start of day
    }
    
    if (dateTo) {
      toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999); // End of day
    }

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

    // 2. Calculate settlement pending: commission to collect, vendor payable
    let pendingVendorOwes = 0; // Commission pending (vendor owes admin)
    let pendingAdminOwes = 0;  // Vendor payable pending (admin owes vendor)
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

    // 3. Get all completed settlements for this vendor (with date filter)
    let settlementsQuery = supabase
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
    
    // Apply date filter if provided
    if (fromDate) {
      settlementsQuery = settlementsQuery.gte("settlement_date", fromDate.toISOString());
    }
    if (toDate) {
      settlementsQuery = settlementsQuery.lte("settlement_date", toDate.toISOString());
    }
    
    const { data: completedSettlements, error: settlementsError } = await settlementsQuery;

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

    // 5. Get total collections from vendor (from settlement_collections table) (with date filter)
    let collectionsQuery = supabase
      .from("settlement_collections")
      .select("collected_amount, total_amount, due_amount, collected_at")
      .eq("vendor_id", id);
    
    // Apply date filter if provided
    if (fromDate) {
      collectionsQuery = collectionsQuery.gte("collected_at", fromDate.toISOString());
    }
    if (toDate) {
      collectionsQuery = collectionsQuery.lte("collected_at", toDate.toISOString());
    }
    
    const { data: collections, error: collectionsError } = await collectionsQuery;

    if (collectionsError) {
      console.error("Collections fetch error:", collectionsError);
      // Don't fail if collections table doesn't exist or has no data
    }

    // 6. Calculate total collected from vendor
    const totalCollectedFromVendor = (collections || []).reduce(
      (sum, c) => sum + parseFloat(c.collected_amount?.toString() || "0"),
      0
    );

    // Get latest collection for current due amount (only if no date filter, otherwise calculate from filtered data)
    let currentDueFromVendor = 0;
    if (!fromDate && !toDate) {
      // Only get latest due if no date filter (for all-time view)
      const { data: latestCollectionData } = await supabase
        .from("settlement_collections")
        .select("due_amount, collected_at")
        .eq("vendor_id", id)
        .order("collected_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      currentDueFromVendor = latestCollectionData
        ? parseFloat(latestCollectionData.due_amount?.toString() || "0")
        : 0;
    } else {
      // If date filter is applied, use the latest due from filtered collections
      if (collections && collections.length > 0) {
        const latestCollection = collections.sort((a: any, b: any) => 
          new Date(b.collected_at).getTime() - new Date(a.collected_at).getTime()
        )[0];
        currentDueFromVendor = parseFloat(latestCollection.due_amount?.toString() || "0");
      }
    }

    // 7. Calculate comprehensive totals
    const totalVendorOwes = pendingVendorOwes + currentDueFromVendor; // Current pending + any remaining due
    const totalAdminOwes = pendingAdminOwes; // Only pending (settled amounts are already paid)
    const netAmount = totalVendorOwes - totalAdminOwes;

    // 8. Total amounts ever transacted
    const totalGivenByVendor = totalCollectedFromVendor + totalSettlementsCollectedFromVendor;
    const totalGivenByAdmin = totalSettlementsPaidToVendor;

    return NextResponse.json({
      // Simple stats for vendor detail (all-time)
      stats: {
        total_orders: totalOrders,
        total_revenue: totalRevenue,
        total_commission: totalCommission,
        pending_to_pay: pendingAdminOwes, // Admin owes vendor (from delivered, not settled)
      },
      // Settlement pending (from orders not yet settled)
      pending: {
        vendor_owes: pendingVendorOwes, // Commission to be collected from vendor
        admin_owes: pendingAdminOwes,   // Vendor payable (admin to pay vendor)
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
