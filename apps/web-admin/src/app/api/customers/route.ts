/**
 * Customers API
 * GET /api/customers - List customers (users with role 'customer')
 * POST /api/customers - Create a new customer
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getCachedAdmin } from "@/lib/auth-cache";

// GET - List customers
export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    
    // OPTIMIZED: Use cached auth (60s TTL) instead of verifying every time
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    // Build query - include all users except admins and vendors
    let query = supabase
      .from("users")
      .select("*", { count: "exact" })
      .not("role", "eq", "admin")
      .not("role", "eq", "vendor")
      .order("created_at", { ascending: false });

    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`);
    }

    // Pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data: customers, count, error } = await query;

    if (error) {
      console.error("Customers fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // OPTIMIZED: Get order statistics using efficient aggregation
    const customerIds = (customers || []).map((c: any) => c.id);
    const orderStats = new Map<string, { total_orders: number; total_spent: number }>();

    if (customerIds.length > 0) {
      // Fetch orders for all customers in a single query
      const { data: ordersData } = await supabase
        .from("orders")
        .select("customer_id, total_amount")
        .in("customer_id", customerIds);

      // OPTIMIZED: Use Map for O(1) lookups and single-pass aggregation
      if (ordersData && ordersData.length > 0) {
        for (const order of ordersData) {
          const existing = orderStats.get(order.customer_id) || { total_orders: 0, total_spent: 0 };
          orderStats.set(order.customer_id, {
            total_orders: existing.total_orders + 1,
            total_spent: existing.total_spent + (order.total_amount || 0),
          });
        }
      }
    }

    // Attach order statistics to customers
    const customersWithStats = (customers || []).map((customer: any) => {
      const stats = orderStats.get(customer.id) || { total_orders: 0, total_spent: 0 };
      return {
        ...customer,
        total_orders: stats.total_orders,
        total_spent: stats.total_spent,
      };
    });

    return NextResponse.json({
      customers: customersWithStats,
      total: count,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (error: any) {
    console.error("Customers API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

