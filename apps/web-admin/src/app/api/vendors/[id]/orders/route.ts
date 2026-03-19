/**
 * GET /api/vendors/[id]/orders
 * Get all orders for a vendor with filters (status, payment, date range, etc.)
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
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
    const fullSelectColumns = `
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
    `;

    const minimalSelectColumns = `
        id,
        order_number,
        status,
        total_amount,
        created_at,
        updated_at,
        customer_id
    `;

    let query = supabase
      .from("orders")
      .select(fullSelectColumns, { count: "exact" })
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

    let { data: orders, count, error: ordersError } = await query;

    // Fallback if schema drift detected
    if (ordersError) {
      const errorMessage = `${ordersError.message || ""} ${ordersError.details || ""}`.toLowerCase();
      if (errorMessage.includes("column") || errorMessage.includes("does not exist") || errorMessage.includes("settlement") || errorMessage.includes("commission_rate")) {
        console.warn("[Vendor Orders] Schema drift detected, retrying with minimal select:", ordersError.message);
        
        let fallbackQuery = supabase
          .from("orders")
          .select(minimalSelectColumns, { count: "exact" })
          .eq("vendor_id", id)
          .order("created_at", { ascending: false });

        // Reapply simpler filters
        if (status) {
          fallbackQuery = fallbackQuery.eq("status", status);
        }

        if (dateFrom) {
          fallbackQuery = fallbackQuery.gte("created_at", dateFrom);
        }

        if (dateTo) {
          const endDate = new Date(dateTo);
          endDate.setDate(endDate.getDate() + 1);
          fallbackQuery = fallbackQuery.lt("created_at", endDate.toISOString());
        }

        if (search) {
          fallbackQuery = fallbackQuery.ilike("order_number", `%${search}%`);
        }

        fallbackQuery = fallbackQuery.range(offset, offset + limit - 1);
        const fallbackResult = await fallbackQuery;
        orders = fallbackResult.data as any;
        count = fallbackResult.count;
        ordersError = fallbackResult.error;
      }
    }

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
      // Safely access optional fields that might not exist in older schemas
      const paymentMethod = (order as any).payment_method_at_order_time;
      const isCOD = paymentMethod === "cod" || paymentMethod === "cash_on_delivery";
      
      const itemsCount = itemsCountMap.get(order.id) || 0;
      const orderPayments = paymentsMap.get(order.id) || [];
      const payment = orderPayments[0];
      const isPaid = payment?.status === "completed";
      // Handle missing settlement_id field
      const settlementId = (order as any).settlement_id;
      const isDue = settlementId === null && order.status === "delivered";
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

    // Calculate statistics with safe field access
    const totalOrders = count || 0;
    const totalRevenue = (orders || []).reduce((sum, o) => sum + (parseFloat(o.total_amount?.toString() || "0") || 0), 0);
    const totalCommission = (orders || []).reduce((sum, o) => sum + (parseFloat((o as any).commission_amount?.toString() || "0") || 0), 0);
    const totalVendorPayable = (orders || []).reduce((sum, o) => sum + (parseFloat((o as any).vendor_payable?.toString() || "0") || 0), 0);
    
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
