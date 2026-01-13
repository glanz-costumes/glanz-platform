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

    // Build query - get users with role 'customer' or no role (default customers)
    let query = supabase
      .from("users")
      .select("*", { count: "exact" })
      .or("role.eq.customer,role.is.null")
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

// POST - Create a new customer
export async function POST(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    
    // OPTIMIZED: Use cached auth (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const { email, password, full_name, phone } = body;

    // Validate required fields
    if (!email || !password || !full_name) {
      return NextResponse.json({ error: "Email, password, and full name are required" }, { status: 400 });
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    // Check if email already exists
    const { data: existingUser } = await supabase
      .from("users")
      .select("id, email")
      .eq("email", email.toLowerCase())
      .single();

    if (existingUser) {
      return NextResponse.json({ error: "Email already exists" }, { status: 400 });
    }

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: email.toLowerCase(),
      password,
      email_confirm: true,
    });

    if (authError || !authData.user) {
      console.error("Auth user creation error:", authError);
      return NextResponse.json({ error: "Failed to create user account" }, { status: 500 });
    }

    // Create user record
    const { data: user, error: userError } = await supabase
      .from("users")
      .insert({
        id: authData.user.id,
        email: email.toLowerCase(),
        full_name: full_name.trim(),
        phone: phone?.trim() || null,
        role: "customer",
      })
      .select()
      .single();

    if (userError) {
      console.error("User record creation error:", userError);
      // Attempt to delete auth user if user record creation fails
      await supabase.auth.admin.deleteUser(authData.user.id);
      return NextResponse.json({ error: "Failed to create user record" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      customer: user,
    });
  } catch (error: any) {
    console.error("Create customer API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
