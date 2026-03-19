/**
 * Customer Detail API
 * GET /api/customers/[id] - Get customer details with order history
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

// GET - Get customer details with order history
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Use verifyAdminAuth
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    // OPTIMIZED: Run customer and addresses queries in parallel
    const [customerResult, addressesResult] = await Promise.all([
      supabase
        .from("users")
        .select("id, email, phone, full_name, avatar_url, created_at, updated_at")
        .eq("id", id)
        .single(),
      supabase
        .from("addresses")
        .select("*")
        .eq("user_id", id)
        .order("created_at", { ascending: false })
    ]);

    const { data: customer, error: customerError } = customerResult;
    const { data: addresses, error: addressesError } = addressesResult;

    if (customerError || !customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    // OPTIMIZED: Get customer orders with pagination support
    const { searchParams } = new URL(request.url);
    const ordersPage = parseInt(searchParams.get("ordersPage") || "1");
    const ordersLimit = parseInt(searchParams.get("ordersLimit") || "50");
    const ordersFrom = (ordersPage - 1) * ordersLimit;
    const ordersTo = ordersFrom + ordersLimit - 1;

    // Fetch orders
    const { data: orders, error: ordersError, count: ordersCount } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        status,
        total_amount,
        subtotal,
        tax_amount,
        shipping_amount,
        discount_amount,
        created_at,
        delivered_at,
        shipped_at,
        vendor_id
      `, { count: "exact" })
      .eq("customer_id", id)
      .order("created_at", { ascending: false })
      .range(ordersFrom, ordersTo);

    if (ordersError) {
      console.error("Orders fetch error:", ordersError);
    }

    const ordersList = orders || [];

    // Fetch vendors separately if orders exist
    let vendorMap = new Map<string, { id: string; store_name: string; business_name: string | null }>();
    if (ordersList.length > 0) {
      const vendorIds = [...new Set(ordersList.map((o: any) => o.vendor_id).filter(Boolean))];
      if (vendorIds.length > 0) {
        const { data: vendors } = await supabase
          .from("vendors")
          .select("id, store_name, business_name")
          .in("id", vendorIds);
        
        if (vendors) {
          vendors.forEach((v: any) => {
            vendorMap.set(String(v.id), {
              id: String(v.id),
              store_name: String(v.store_name),
              business_name: v.business_name || null,
            });
          });
        }
      }
    }

    // Attach vendor info and items count
    const ordersWithVendor = ordersList.map((order: any) => ({
      id: String(order.id),
      order_number: String(order.order_number),
      status: String(order.status || "pending"),
      total_amount: Number(order.total_amount) || 0,
      subtotal: Number(order.subtotal) || 0,
      tax_amount: Number(order.tax_amount) || 0,
      shipping_amount: Number(order.shipping_amount) || 0,
      discount_amount: Number(order.discount_amount) || 0,
      created_at: String(order.created_at),
      delivered_at: order.delivered_at || null,
      shipped_at: order.shipped_at || null,
      vendor: order.vendor_id ? (vendorMap.get(String(order.vendor_id)) || null) : null,
    }));

    // Calculate statistics
    const { data: allOrdersForStats } = await supabase
      .from("orders")
      .select("total_amount")
      .eq("customer_id", id);

    const totalOrders = ordersCount || 0;
    const totalSpent = (allOrdersForStats || []).reduce((sum: number, order: any) => sum + (Number(order.total_amount) || 0), 0);
    const averageOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;

    // Get order items count
    const orderIds = ordersWithVendor.map((o) => o.id);
    const orderItemsCount = new Map<string, number>();
    
    if (orderIds.length > 0) {
      const { data: itemsData } = await supabase
        .from("order_items")
        .select("order_id, quantity")
        .in("order_id", orderIds);
      
      if (itemsData) {
        for (const item of itemsData) {
          const currentCount = orderItemsCount.get(String(item.order_id)) || 0;
          orderItemsCount.set(String(item.order_id), currentCount + (item.quantity || 0));
        }
      }
    }

    const ordersWithItemsCount = ordersWithVendor.map((order) => ({
      ...order,
      items_count: orderItemsCount.get(order.id) || 0,
    }));

    return NextResponse.json({
      customer: {
        ...customer,
        total_orders: totalOrders,
        total_spent: totalSpent,
        average_order_value: averageOrderValue,
      },
      addresses: addresses || [],
      orders: ordersWithItemsCount,
      ordersPagination: {
        page: ordersPage,
        limit: ordersLimit,
        total: ordersCount || 0,
        totalPages: Math.ceil((ordersCount || 0) / ordersLimit),
      },
    });
  } catch (error: any) {
    console.error("Customer detail API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
