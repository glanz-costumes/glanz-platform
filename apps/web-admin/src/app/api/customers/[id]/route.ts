/**
 * Customer Detail API
 * GET /api/customers/[id] - Get customer details with order history
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getCachedAdmin } from "@/lib/auth-cache";

// GET - Get customer details with order history
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    console.log("[Customer Detail API] Starting request");
    const { id } = await params;
    console.log("[Customer Detail API] Customer ID:", id);
    
    let supabase;
    try {
      supabase = createAdminClient();
      console.log("[Customer Detail API] Admin client created successfully");
    } catch (clientError: any) {
      console.error("[Customer Detail API] Failed to create admin client:", clientError.message);
      return NextResponse.json(
        { 
          error: "Server configuration error", 
          details: clientError.message,
          hint: "Check if SUPABASE_SERVICE_ROLE_KEY is set in .env.local"
        },
        { status: 500 }
      );
    }
    
    // Use cached auth verification (60s TTL)
    console.log("[Customer Detail API] Checking auth...");
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      console.error("[Customer Detail API] Auth error:", auth.error);
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    console.log("[Customer Detail API] Auth successful");

    // OPTIMIZED: Run customer and addresses queries in parallel with proper error handling
    console.log("[Customer Detail API] Fetching customer and addresses...");
    let customerResult, addressesResult;
    
    try {
      [customerResult, addressesResult] = await Promise.all([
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
    } catch (queryError: any) {
      console.error("[Customer Detail API] Database query error:", queryError);
      return NextResponse.json(
        { 
          error: "Database query failed", 
          details: queryError.message 
        },
        { status: 500 }
      );
    }

    const { data: customer, error: customerError } = customerResult;
    const { data: addresses, error: addressesError } = addressesResult;

    // Log addresses error but don't fail the request
    if (addressesError) {
      console.error("[Customer Detail API] Addresses fetch error:", addressesError);
    }

    if (customerError || !customer) {
      console.error("[Customer Detail API] Customer not found:", customerError?.message);
      return NextResponse.json(
        { 
          error: "Customer not found",
          details: customerError?.message 
        },
        { status: 404 }
      );
    }

    // OPTIMIZED: Get customer orders with pagination support and limit
    const { searchParams } = new URL(request.url);
    const ordersPage = parseInt(searchParams.get("ordersPage") || "1");
    const ordersLimit = parseInt(searchParams.get("ordersLimit") || "50"); // Default 50, can be increased
    const ordersFrom = (ordersPage - 1) * ordersLimit;
    const ordersTo = ordersFrom + ordersLimit - 1;

    // FIXED: Fetch orders first with vendor_id, then fetch vendors separately
    // This is more reliable than using foreign key references which may not exist
    console.log("[Customer Detail API] Fetching orders...");
    let orders: any[] | null = null;
    let ordersError: any = null;
    let ordersCount: number | null = null;
    
    try {
      const ordersResult = await supabase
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

      orders = ordersResult.data;
      ordersError = ordersResult.error;
      ordersCount = ordersResult.count;
    } catch (ordersQueryException: any) {
      console.error("[Customer Detail API] Orders query exception:", ordersQueryException);
      return NextResponse.json(
        { 
          error: "Database connection error", 
          details: ordersQueryException.message 
        },
        { status: 500 }
      );
    }

    // FIXED: Properly handle errors - return error response instead of silently continuing
    if (ordersError) {
      console.error("[Customer Detail API] Orders fetch error:", ordersError);
      return NextResponse.json(
        { 
          error: "Failed to fetch orders", 
          details: ordersError.message 
        },
        { status: 500 }
      );
    }

    // FIXED: Ensure orders is always an array
    const ordersList = orders || [];

    // Fetch vendors separately if orders exist with proper error handling
    let vendorMap = new Map<string, { id: string; store_name: string; business_name: string | null }>();
    if (ordersList.length > 0) {
      try {
        const vendorIds = [...new Set(ordersList.map((o: any) => o.vendor_id).filter(Boolean))];
        if (vendorIds.length > 0) {
          const { data: vendors, error: vendorsError } = await supabase
            .from("vendors")
            .select("id, store_name, business_name")
            .in("id", vendorIds);
          
          if (vendorsError) {
            console.error("[Customer Detail API] Vendors fetch error:", vendorsError);
            // Don't fail the whole request if vendors fail - just log it
          } else if (Array.isArray(vendors) && vendors.length > 0) {
            vendors.forEach((v: any) => {
              if (v && v.id) {
                vendorMap.set(String(v.id), {
                  id: String(v.id),
                  store_name: String(v.store_name || ""),
                  business_name: v.business_name ? String(v.business_name) : null,
                });
              }
            });
          }
        }
      } catch (vendorQueryError: any) {
        console.error("[Customer Detail API] Vendor query exception:", vendorQueryError);
        // Continue without vendor info - don't fail the whole request
      }
    }

    // Attach vendor info to orders with proper type safety and null checks
    const ordersWithVendor = ordersList.map((order: any) => {
      // Validate required fields exist
      if (!order || !order.id || !order.order_number) {
        console.error("[Customer Detail API] Invalid order data:", order);
        return null;
      }

      return {
        id: String(order.id),
        order_number: String(order.order_number),
        status: String(order.status || "pending"),
        total_amount: Number(order.total_amount) || 0,
        subtotal: Number(order.subtotal) || 0,
        tax_amount: Number(order.tax_amount) || 0,
        shipping_amount: Number(order.shipping_amount) || 0,
        discount_amount: Number(order.discount_amount) || 0,
        created_at: String(order.created_at || new Date().toISOString()),
        delivered_at: order.delivered_at ? String(order.delivered_at) : null,
        shipped_at: order.shipped_at ? String(order.shipped_at) : null,
        vendor: order.vendor_id ? (vendorMap.get(String(order.vendor_id)) || null) : null,
      };
    }).filter((order): order is NonNullable<typeof order> => order !== null);

    // OPTIMIZED: Calculate customer statistics efficiently with proper error handling
    // Get total count and total spent using aggregation (single query)
    let totalOrdersCount: number | null = null;
    let allOrdersForStats: any[] | null = null;
    
    try {
      const countResult = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("customer_id", id);

      if (countResult.error) {
        console.error("[Customer Detail API] Total orders count error:", countResult.error);
        // Don't fail - just use 0
      } else {
        totalOrdersCount = countResult.count;
      }
    } catch (countQueryError: any) {
      console.error("[Customer Detail API] Count query exception:", countQueryError);
      // Continue with 0
    }

    try {
      // Get total spent using aggregation - fetch only total_amount column
      const statsResult = await supabase
        .from("orders")
        .select("total_amount")
        .eq("customer_id", id);

      if (statsResult.error) {
        console.error("[Customer Detail API] Total spent stats error:", statsResult.error);
        // Don't fail - just use 0
      } else {
        allOrdersForStats = statsResult.data;
      }
    } catch (statsQueryError: any) {
      console.error("[Customer Detail API] Stats query exception:", statsQueryError);
      // Continue with empty array
    }

    const totalOrders = totalOrdersCount || 0;
    
    // FIXED: Safe reduce with proper null/undefined handling
    const totalSpent = Array.isArray(allOrdersForStats) 
      ? allOrdersForStats.reduce((sum: number, order: any) => {
          if (!order || typeof order !== "object") {
            return sum;
          }
          const amount = Number(order.total_amount);
          return sum + (isNaN(amount) ? 0 : amount);
        }, 0)
      : 0;
    
    const averageOrderValue = totalOrders > 0 && totalSpent > 0 
      ? Math.round((totalSpent / totalOrders) * 100) / 100 
      : 0;

    // OPTIMIZED: Get order items count using efficient Map aggregation with error handling
    const orderIds = ordersWithVendor.map((o) => o.id);
    const orderItemsCount = new Map<string, number>();
    
    if (orderIds.length > 0) {
      try {
        const { data: itemsData, error: itemsError } = await supabase
          .from("order_items")
          .select("order_id, quantity")
          .in("order_id", orderIds);
        
        if (itemsError) {
          console.error("[Customer Detail API] Order items fetch error:", itemsError);
          // Don't fail the whole request if items fail - just log it
        } else if (Array.isArray(itemsData) && itemsData.length > 0) {
          // OPTIMIZED: Use Map for O(1) lookups and single-pass aggregation with validation
          for (const item of itemsData) {
            if (item && item.order_id && typeof item.quantity === "number") {
              const currentCount = orderItemsCount.get(String(item.order_id)) || 0;
              orderItemsCount.set(
                String(item.order_id),
                currentCount + (item.quantity || 0)
              );
            }
          }
        }
      } catch (itemsQueryError: any) {
        console.error("[Customer Detail API] Order items query exception:", itemsQueryError);
        // Continue without items count - don't fail the whole request
      }
    }

    // Attach items count to orders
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
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);
    console.error("Error name:", error.name);
    
    // Return detailed error in development
    const errorResponse: any = {
      error: error.message || "Internal server error",
    };
    
    if (process.env.NODE_ENV === "development") {
      errorResponse.details = error.stack;
      errorResponse.name = error.name;
    }
    
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
