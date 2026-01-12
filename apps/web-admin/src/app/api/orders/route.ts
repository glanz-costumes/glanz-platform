/**
 * Orders API
 * GET /api/orders - List orders with filters
 * POST /api/orders - Create a new order (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { OrderStatus, PaymentGateway, PaymentStatus } from "@glanz/contracts";
import { calculateCommission } from "@/lib/commission-calculator";
import { createRazorpayPaymentLink } from "@/lib/razorpay-client";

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

  const { data: adminUser, error: userError } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (userError || !adminUser) {
    console.error("User role check error:", userError);
    return { error: "Forbidden", status: 403 };
  }

  if (adminUser.role !== "admin") {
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

    // Handle search - check if it looks like an order number
    // Order number format: GLZ + vendor_id (3 chars/digits) + date (6 digits: DDMMYY)
    // Example: GLZ001010126 (GLZ + 001 + 010126 = 01 Jan 2026)
    // If it's an order number, filter at DB level; otherwise, we'll filter client-side
    const searchUpper = search?.toUpperCase().trim() || "";
    const isOrderNumberSearch = search && (
      /^GL[AZ][A-Z0-9]{3}\d{6}$/.test(searchUpper) || // Exact format: GLZ/GLA + 3 chars + 6 digits (e.g., GLZ001010126)
      /^GL[AZ]\d+$/.test(searchUpper) || // GLZ/GLA followed by digits (partial match like GLZ001, GLZ001010, etc.)
      searchUpper.startsWith("GLZ") || // Starts with GLZ (partial match)
      searchUpper.startsWith("GLA") // Starts with GLA (partial match for backward compatibility)
    );
    
    if (search && isOrderNumberSearch) {
      // Filter by order_number at database level for order number searches
      query = query.ilike("order_number", `%${search}%`);
    }
    // For customer/vendor searches, don't filter at DB level - we'll filter client-side

    // Pagination - for customer/vendor searches, we'll handle pagination after client-side filtering
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    
    // If searching by customer/vendor (not order number), fetch a larger batch for client-side filtering
    // Otherwise use normal pagination
    if (search && !isOrderNumberSearch) {
      // Fetch up to 500 orders for client-side filtering (reasonable limit)
      query = query.range(0, 499);
    } else {
      query = query.range(from, to);
    }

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
    let ordersWithCounts = orders?.map((order: any) => ({
      ...order,
      items_count: itemsCountMap.get(order.id) || 0,
    })) || [];

    // Filter by customer/vendor/phone if searching (and not an order number search)
    if (search && !isOrderNumberSearch) {
      const searchLower = search.toLowerCase();
      ordersWithCounts = ordersWithCounts.filter((order: any) => {
        const matchesOrderNumber = order.order_number?.toLowerCase().includes(searchLower);
        const matchesCustomerName = order.customer?.full_name?.toLowerCase().includes(searchLower);
        const matchesCustomerEmail = order.customer?.email?.toLowerCase().includes(searchLower);
        const matchesCustomerPhone = order.customer?.phone?.toLowerCase().includes(searchLower);
        const matchesVendorName = order.vendor?.store_name?.toLowerCase().includes(searchLower);
        const matchesVendorEmail = order.vendor?.email?.toLowerCase().includes(searchLower);
        
        return matchesOrderNumber || matchesCustomerName || matchesCustomerEmail || matchesCustomerPhone || matchesVendorName || matchesVendorEmail;
      });
      
      // Apply pagination after filtering for customer/vendor searches
      const filteredTotal = ordersWithCounts.length;
      const paginatedOrders = ordersWithCounts.slice(from, from + limit);
      
      return NextResponse.json({
        orders: paginatedOrders,
        total: filteredTotal,
        page,
        limit,
        totalPages: Math.ceil(filteredTotal / limit),
      });
    }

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

// Generate order number: GLZ + vendor_code (3 digits) + date (DDMMYY)
// Example: GLZ001010126 (GLZ + 001 + 010126 = 01 Jan 2026)
function generateOrderNumber(vendorId: string): string {
  // Convert vendor UUID to a consistent 3-digit code (001-999)
  // Using a simple hash function to ensure consistency
  let hash = 0;
  for (let i = 0; i < vendorId.length; i++) {
    const char = vendorId.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  // Convert to positive number between 1-999
  const vendorCode = String(Math.abs(hash % 999) + 1).padStart(3, '0');
  
  // Format date as DDMMYY
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = String(now.getFullYear()).slice(-2);
  const dateStr = `${day}${month}${year}`;
  
  return `GLZ${vendorCode}${dateStr}`;
}

// Tax Constants
const TAX_THRESHOLD_INCLUSIVE = 2625;
const TAX_RATE_LOW = 0.05;
const TAX_RATE_HIGH = 0.18;

interface OrderItemInsert {
  product_id: string;
  variant_id: string | null;
  product_name: string;
  variant_name: string | null;
  product_image_url: string | null;
  unit_price: number;
  original_price: number | null;
  quantity: number;
  total_price: number;
}

// POST - Create a new order (admin only)
export async function POST(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    
    const auth = await verifyAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const { customer_id, vendor_id, items, shipping_address, payment_method, customer_notes } = body;

    // Validate required fields
    if (!customer_id || !vendor_id || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Customer ID, vendor ID, and items are required" }, { status: 400 });
    }

    if (!shipping_address || !shipping_address.full_name || !shipping_address.address_line1 || !shipping_address.city || !shipping_address.state || !shipping_address.pincode) {
      return NextResponse.json({ error: "Complete shipping address is required" }, { status: 400 });
    }

    // Verify customer exists
    const { data: customer, error: customerError } = await supabase
      .from("users")
      .select("id, email, full_name, phone")
      .eq("id", customer_id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    // Verify vendor exists and get subscription plan
    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("id, store_name, subscription_plan, subscription_status")
      .eq("id", vendor_id)
      .single();

    if (vendorError || !vendor) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }

    // Fetch products and calculate totals
    let subtotalExclusive = 0;
    let totalTaxAmount = 0;
    let totalInclusivePrice = 0;
    const orderItemsData: OrderItemInsert[] = [];

    for (const item of items) {
      const { data: product, error: productError } = await supabase
        .from("products")
        .select("id, name, base_price, compare_at_price, primary_image_url, vendor_id")
        .eq("id", item.product_id)
        .eq("vendor_id", vendor_id)
        .single();

      if (productError || !product) {
        return NextResponse.json({ error: `Product ${item.product_id} not found or doesn't belong to this vendor` }, { status: 400 });
      }

      let variantPrice = product.base_price;
      let variantOriginalPrice = product.compare_at_price;
      let variantName = null;
      let variantImage = product.primary_image_url;
      let variantStock = null;

      // Get variant details if provided
      if (item.variant_id) {
        const { data: variant, error: variantError } = await supabase
          .from("product_variants")
          .select("id, price, compare_at_price, name, size, color, image_url, stock_quantity")
          .eq("id", item.variant_id)
          .eq("product_id", item.product_id)
          .single();

        if (variantError || !variant) {
          return NextResponse.json({ error: `Variant ${item.variant_id} not found` }, { status: 400 });
        }

        variantPrice = variant.price;
        variantOriginalPrice = variant.compare_at_price || product.compare_at_price;
        variantName = [variant.size, variant.color].filter(Boolean).join(" / ") || null;
        variantImage = variant.image_url || variantImage;
        variantStock = variant.stock_quantity ?? 0;

        // Check stock availability for variant
        if (variantStock < item.quantity) {
          const variantDisplayName = variantName || [variant.size, variant.color].filter(Boolean).join(" / ") || `Variant ${item.variant_id}`;
          return NextResponse.json({ 
            error: `Insufficient stock for variant "${variantDisplayName}" of product "${product.name}". Available: ${variantStock}, Requested: ${item.quantity}` 
          }, { status: 400 });
        }
      } else {
        // For products without variants, check total stock
        const { data: productDetails, error: productDetailsError } = await supabase
          .from("products")
          .select("total_stock")
          .eq("id", item.product_id)
          .single();

        if (!productDetailsError && productDetails) {
          const totalStock = productDetails.total_stock || 0;
          if (totalStock < item.quantity) {
            return NextResponse.json({ 
              error: `Insufficient stock for product "${product.name}". Available: ${totalStock}, Requested: ${item.quantity}` 
            }, { status: 400 });
          }
        }
      }

      const itemTotalInclusive = variantPrice * item.quantity;
      totalInclusivePrice += itemTotalInclusive;

      // Calculate tax component (tax inclusive pricing)
      const taxRate = variantPrice <= TAX_THRESHOLD_INCLUSIVE ? TAX_RATE_LOW : TAX_RATE_HIGH;
      const itemTaxAmount = itemTotalInclusive - itemTotalInclusive / (1 + taxRate);
      const itemBaseAmount = itemTotalInclusive - itemTaxAmount;

      totalTaxAmount += itemTaxAmount;
      subtotalExclusive += itemBaseAmount;

      orderItemsData.push({
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        product_name: product.name,
        variant_name: variantName,
        product_image_url: variantImage,
        unit_price: variantPrice,
        original_price: variantOriginalPrice,
        quantity: item.quantity,
        total_price: itemTotalInclusive,
      });
    }

    // Calculate totals
    const shippingAmount = totalInclusivePrice > 1999 ? 0 : 99;
    const discountAmount = 0;
    const totalAmount = totalInclusivePrice + shippingAmount - discountAmount;

    // Calculate commission using commission calculator
    const paymentMethodForCommission = payment_method || PaymentGateway.CASH_ON_DELIVERY;
    const commissionCalc = calculateCommission(
      totalAmount,
      vendor.subscription_plan,
      paymentMethodForCommission
    );

    // Create shipping address snapshot
    const shippingAddressSnapshot = {
      full_name: shipping_address.full_name,
      phone: shipping_address.phone || customer.phone || null,
      address_line1: shipping_address.address_line1,
      address_line2: shipping_address.address_line2 || null,
      landmark: shipping_address.landmark || null,
      city: shipping_address.city,
      state: shipping_address.state,
      pincode: shipping_address.pincode,
      country: shipping_address.country || "India",
    };

    // Determine payment gateway
    const paymentGateway = Object.values(PaymentGateway).includes(payment_method as PaymentGateway)
      ? payment_method
      : PaymentGateway.CASH_ON_DELIVERY;

    // Create order
    const orderNumber = generateOrderNumber(vendor_id);
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_id: customer_id,
        vendor_id: vendor_id,
        status: paymentGateway === PaymentGateway.CASH_ON_DELIVERY ? OrderStatus.PLACED : OrderStatus.PENDING,
        total_amount: totalAmount,
        subtotal: subtotalExclusive,
        tax_amount: totalTaxAmount,
        shipping_amount: shippingAmount,
        discount_amount: discountAmount,
        commission_amount: commissionCalc.commissionAmount,
        commission_rate: commissionCalc.commissionRate,
        vendor_payable: commissionCalc.vendorPayable,
        plan_at_order_time: vendor.subscription_plan,
        payment_method_at_order_time: paymentGateway,
        shipping_address: shippingAddressSnapshot,
        customer_notes: customer_notes || null,
      })
      .select()
      .single();

    if (orderError || !order) {
      console.error("Order creation error:", orderError);
      return NextResponse.json({ error: `Failed to create order: ${orderError?.message || "Unknown error"}` }, { status: 500 });
    }

    // Create order items
    const orderItems = orderItemsData.map((item) => ({
      ...item,
      order_id: order.id,
    }));

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems);

    if (itemsError) {
      console.error("Order items creation error:", itemsError);
      
      // Rollback order
      await supabase.from("orders").delete().eq("id", order.id);
      
      // Provide detailed error message
      let errorMessage = `Failed to create order items: ${itemsError.message}`;
      
      // Check if it's a stock constraint violation
      if (itemsError.message?.includes("check_variant_stock_positive") || 
          itemsError.message?.includes("check_product_stock_positive")) {
        errorMessage = `Stock constraint violation: One or more products/variants do not have sufficient stock. The stock may have been depleted by another order. Please check stock levels and try again. Original error: ${itemsError.message}`;
      }
      
      return NextResponse.json({ error: errorMessage, details: itemsError }, { status: 500 });
    }

    // Handle Razorpay payment link creation if payment method is Razorpay
    let paymentLinkId: string | null = null;
    let paymentLinkUrl: string | null = null;
    
    if (paymentGateway === PaymentGateway.RAZORPAY) {
      try {
        // Create Razorpay Payment Link directly (Razorpay will send email/SMS automatically)
        const amountInPaise = Math.round(totalAmount * 100);
        const customerPhone = customer.phone || shipping_address.phone;
        const customerName = customer.full_name || "Customer";
        
        if (!customerPhone) {
          // Rollback order and items
          await supabase.from("order_items").delete().eq("order_id", order.id);
          await supabase.from("orders").delete().eq("id", order.id);
          return NextResponse.json({ 
            error: "Customer phone number is required for Razorpay payment links" 
          }, { status: 400 });
        }

        // Build callback URL (optional)
        const callbackUrl = process.env.NEXT_PUBLIC_APP_URL 
          ? `${process.env.NEXT_PUBLIC_APP_URL}/payment/success?orderId=${order.id}`
          : undefined;

        const paymentLinkResult = await createRazorpayPaymentLink(
          amountInPaise,
          customer.email,
          customerName,
          customerPhone,
          `Payment for Order ${orderNumber}`,
          order.id,
          callbackUrl
        );

        if (!paymentLinkResult.success || !paymentLinkResult.paymentLink) {
          console.error("Failed to create Razorpay payment link:", paymentLinkResult.error);
          console.error("Payment link creation details:", {
            customerEmail: customer.email,
            customerName: customerName,
            customerPhone: customerPhone,
            amountInPaise,
            error: paymentLinkResult.error,
            error_code: paymentLinkResult.error_code,
          });
          // Rollback order and items
          await supabase.from("order_items").delete().eq("order_id", order.id);
          await supabase.from("orders").delete().eq("id", order.id);
          return NextResponse.json({ 
            error: `Failed to create Razorpay payment link: ${paymentLinkResult.error || "Unknown error"}` 
          }, { status: 500 });
        }

        paymentLinkId = paymentLinkResult.payment_link_id;
        paymentLinkUrl = paymentLinkResult.short_url;

        console.log("Razorpay payment link created successfully:", {
          paymentLinkId,
          paymentLinkUrl,
          customerEmail: customer.email,
          customerPhone: customerPhone,
          // Razorpay will automatically send email/SMS to customer
        });
      } catch (razorpayError: any) {
        console.error("Razorpay integration error:", razorpayError);
        // Rollback order and items
        await supabase.from("order_items").delete().eq("order_id", order.id);
        await supabase.from("orders").delete().eq("id", order.id);
        return NextResponse.json({ 
          error: `Failed to initialize Razorpay payment: ${razorpayError.message || "Unknown error"}` 
        }, { status: 500 });
      }
    }

    // Create payment record
    const paymentData: any = {
      order_id: order.id,
      amount: totalAmount,
      status: PaymentStatus.PENDING,
      gateway: paymentGateway,
      payment_mode: paymentGateway === PaymentGateway.CASH_ON_DELIVERY ? "POST-PAID" : "PRE-PAID",
      payment_method: paymentGateway === PaymentGateway.CASH_ON_DELIVERY ? "COD" : null,
    };

    // Store Razorpay payment link ID in gateway_order_id field
    if (paymentLinkId) {
      paymentData.gateway_order_id = paymentLinkId;
    }

    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .insert(paymentData)
      .select()
      .single();

    if (paymentError || !payment) {
      console.error("Payment creation error:", paymentError);
      // Rollback order and items
      await supabase.from("order_items").delete().eq("order_id", order.id);
      await supabase.from("orders").delete().eq("id", order.id);
      return NextResponse.json({ error: `Failed to create payment record: ${paymentError?.message || "Unknown error"}` }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        orderId: order.id,
      },
      payment,
      payment_link: paymentLinkUrl || undefined,
      payment_link_id: paymentLinkId || undefined,
    });
  } catch (error: any) {
    console.error("Create order API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
