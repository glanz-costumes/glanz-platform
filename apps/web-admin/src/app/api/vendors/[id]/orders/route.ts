/**
 * GET /api/vendors/[id]/orders
 * Get all orders for a vendor with filters (status, payment, date range, etc.)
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
    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const status = searchParams.get("status");
    const paymentStatus = searchParams.get("payment_status");
    const settlementStatus = searchParams.get("settlement_status");
    const dateFrom = searchParams.get("date_from");
    const dateTo = searchParams.get("date_to");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
    const offset = (page - 1) * limit;

    // Build query - fetch orders first without relations to avoid foreign key issues
    let query = supabase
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
        commission_amount,
        vendor_payable,
        commission_rate,
        settlement_id,
        settlement_status,
        payment_method_at_order_time,
        plan_at_order_time,
        created_at,
        updated_at,
        delivered_at,
        shipped_at,
        customer_id
      `, { count: "exact" })
      .eq("vendor_id", id)
      .order("created_at", { ascending: false });

    // Apply filters
    if (status) {
      query = query.eq("status", status);
    }

    if (settlementStatus) {
      if (settlementStatus === "not_settled") {
        query = query.is("settlement_id", null);
      } else {
        query = query.eq("settlement_status", settlementStatus);
      }
    }

    if (dateFrom) {
      query = query.gte("created_at", dateFrom);
    }

    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setDate(endDate.getDate() + 1);
      query = query.lt("created_at", endDate.toISOString());
    }

    if (search) {
      query = query.ilike("order_number", `%${search}%`);
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data: orders, count, error: ordersError } = await query;

    if (ordersError) {
      console.error("Orders fetch error:", ordersError);
      return NextResponse.json({ error: "Failed to fetch orders: " + ordersError.message }, { status: 500 });
    }

    // Fetch related data separately to avoid query complexity issues
    const orderIds = (orders || []).map((o: any) => o.id);
    
    // Fetch customers
    const customerIds = [...new Set((orders || []).map((o: any) => o.customer_id).filter(Boolean))];
    const { data: customers } = customerIds.length > 0 ? await supabase
      .from("users")
      .select("id, full_name, email, phone")
      .in("id", customerIds) : { data: [] };

    // Fetch payments
    const { data: payments } = orderIds.length > 0 ? await supabase
      .from("payments")
      .select("id, order_id, status, gateway, amount, transaction_id, paid_at")
      .in("order_id", orderIds)
      .order("created_at", { ascending: false }) : { data: [] };

    // Fetch order items count
    const { data: orderItems } = orderIds.length > 0 ? await supabase
      .from("order_items")
      .select("id, order_id, quantity")
      .in("order_id", orderIds) : { data: [] };

    // Group related data
    const customersMap = new Map((customers || []).map((c: any) => [c.id, c]));
    const paymentsMap = new Map<string, any[]>();
    const itemsCountMap = new Map<string, number>();

    (payments || []).forEach((p: any) => {
      if (!paymentsMap.has(p.order_id)) {
        paymentsMap.set(p.order_id, []);
      }
      paymentsMap.get(p.order_id)!.push(p);
    });

    (orderItems || []).forEach((item: any) => {
      const current = itemsCountMap.get(item.order_id) || 0;
      itemsCountMap.set(item.order_id, current + (item.quantity || 1));
    });

    // Filter by payment status on the server side if needed (after fetching)
    let filteredOrders = orders || [];
    if (paymentStatus) {
      filteredOrders = filteredOrders.filter((order: any) => {
        const orderPayments = paymentsMap.get(order.id) || [];
        const payment = orderPayments[0];
        if (!payment) return paymentStatus === "no_payment";
        return payment.status === paymentStatus;
      });
    }

    // Enrich orders with additional data
    const enrichedOrders = filteredOrders.map((order: any) => {
      const isCOD = order.payment_method_at_order_time === "cod" || 
                    order.payment_method_at_order_time === "cash_on_delivery";
      
      const itemsCount = itemsCountMap.get(order.id) || 0;
      const orderPayments = paymentsMap.get(order.id) || [];
      const payment = orderPayments[0];
      const isPaid = payment?.status === "completed";
      const isDue = order.settlement_id === null && (order.status === "delivered" || order.status === "shipped");
      const customer = customersMap.get(order.customer_id);

      return {
        ...order,
        is_cod: isCOD,
        items_count: itemsCount,
        payment_status: payment?.status || "no_payment",
        is_paid: isPaid,
        is_due: isDue,
        customer: customer || null,
        payments: orderPayments,
      };
    });

    // Calculate statistics
    const totalOrders = count || 0;
    const totalRevenue = (orders || []).reduce((sum, o) => sum + (parseFloat(o.total_amount?.toString() || "0") || 0), 0);
    const totalCommission = (orders || []).reduce((sum, o) => sum + (parseFloat(o.commission_amount?.toString() || "0") || 0), 0);
    const totalVendorPayable = (orders || []).reduce((sum, o) => sum + (parseFloat(o.vendor_payable?.toString() || "0") || 0), 0);
    
    // Status breakdown
    const statusBreakdown = {
      pending: (orders || []).filter((o) => o.status === "pending").length,
      confirmed: (orders || []).filter((o) => o.status === "confirmed").length,
      processing: (orders || []).filter((o) => o.status === "processing").length,
      shipped: (orders || []).filter((o) => o.status === "shipped").length,
      delivered: (orders || []).filter((o) => o.status === "delivered").length,
      cancelled: (orders || []).filter((o) => o.status === "cancelled").length,
      returned: (orders || []).filter((o) => o.status === "returned").length,
      refunded: (orders || []).filter((o) => o.status === "refunded").length,
    };

    return NextResponse.json({
      orders: enrichedOrders,
      pagination: {
        page,
        limit,
        total: totalOrders,
        totalPages: Math.ceil(totalOrders / limit),
      },
      statistics: {
        total_orders: totalOrders,
        total_revenue: totalRevenue,
        total_commission: totalCommission,
        total_vendor_payable: totalVendorPayable,
        status_breakdown: statusBreakdown,
      },
    });
  } catch (error: any) {
    console.error("Vendor orders error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
