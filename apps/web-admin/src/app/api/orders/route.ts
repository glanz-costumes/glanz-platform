/**
 * Orders API
 * GET /api/orders - List orders with filters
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

  const { data: adminUser } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!adminUser || adminUser.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

// GET - List orders with filters
export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const vendorId = searchParams.get("vendorId");
    const customerId = searchParams.get("customerId");
    const settlementStatus = searchParams.get("settlementStatus");
    const paymentStatus = searchParams.get("paymentStatus");
    const search = searchParams.get("search");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    // Build query - select orders with related data
    let query = supabase
      .from("orders")
      .select(`
        *,
        vendor:vendors!orders_vendor_id_fkey(
          id,
          store_name,
          email,
          phone
        ),
        customer:users!orders_customer_id_fkey(
          id,
          full_name,
          email,
          phone
        ),
        payments(
          id,
          amount,
          status,
          gateway,
          gateway_payment_id,
          transaction_id,
          paid_at
        )
      `, { count: "exact" })
      .order("created_at", { ascending: false });

    // Apply filters
    if (status) {
      query = query.eq("status", status);
    }

    if (vendorId) {
      query = query.eq("vendor_id", vendorId);
    }

    if (customerId) {
      query = query.eq("customer_id", customerId);
    }

    if (settlementStatus) {
      query = query.eq("settlement_status", settlementStatus);
    }

    // Payment status filtering will be done post-query since it's in the payments table
    // We'll filter in memory after fetching

    if (startDate) {
      query = query.gte("created_at", startDate);
    }

    if (endDate) {
      // Add one day to include the entire end date
      const endDatePlusOne = new Date(endDate);
      endDatePlusOne.setDate(endDatePlusOne.getDate() + 1);
      query = query.lt("created_at", endDatePlusOne.toISOString());
    }

    if (search) {
      query = query.or(
        `order_number.ilike.%${search}%,customer.full_name.ilike.%${search}%,customer.email.ilike.%${search}%,vendor.store_name.ilike.%${search}%`
      );
    }

    // Pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data: orders, count, error } = await query;

    if (error) {
      console.error("Orders fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get order items count for each order
    const orderIds = orders?.map((o: any) => o.id) || [];
    const { data: itemsCount } = await supabase
      .from("order_items")
      .select("order_id")
      .in("order_id", orderIds);

    // Count items per order
    const itemsCountMap = new Map<string, number>();
    itemsCount?.forEach((item: any) => {
      itemsCountMap.set(item.order_id, (itemsCountMap.get(item.order_id) || 0) + 1);
    });

    // Add items count to orders
    const ordersWithCounts = orders?.map((order: any) => ({
      ...order,
      items_count: itemsCountMap.get(order.id) || 0,
    })) || [];

    // Note: Payment status filtering is complex with nested relationships
    // For now, we return all orders and let the frontend filter if needed
    // Future enhancement: Use a subquery or join to filter by payment status at DB level

    return NextResponse.json({
      orders: ordersWithCounts,
      total: count,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (error: any) {
    console.error("Orders API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
