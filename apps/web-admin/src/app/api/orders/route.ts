/**
 * Orders API - Performance Optimized
 * GET /api/orders - List orders with keyset pagination
 * POST /api/orders - Create a new order (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { OrderStatus, PaymentGateway, PaymentStatus } from "@glanz/contracts";
import { calculateCommission } from "@/lib/commission-calculator";
import { createRazorpayPaymentLink } from "@/lib/razorpay-client";
import { getCachedAdmin } from "@/lib/auth-cache";

// Legacy verifyAdmin for backward compatibility (used in POST)
async function verifyAdmin(request: NextRequest, supabase: any) {
  const auth = await getCachedAdmin(request, supabase);
  if ("error" in auth) {
    return { error: auth.error, status: auth.status };
  }
  return { user: auth.user };
}

// GET - List orders with keyset pagination (optimized)
export async function GET(request: NextRequest) {
  const startTime = performance.now();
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
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    
    // Keyset pagination: cursor is (created_at, id)
    const cursorCreatedAt = searchParams.get("cursorCreatedAt");
    const cursorId = searchParams.get("cursorId");
    const page = parseInt(searchParams.get("page") || "1", 10);
    
    // Use optimized view for list queries (includes denormalized data, no N+1)
    let query = supabase
      .from("orders_list_view")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit + 1); // Fetch one extra to check if there's a next page

    // Apply filters
    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    if (vendorId) {
      query = query.eq("vendor_id", vendorId);
    }

    if (customerId) {
      query = query.eq("customer_id", customerId);
    }

    if (settlementStatus && settlementStatus !== "all") {
      query = query.eq("settlement_status", settlementStatus);
    }

    if (startDate) {
      query = query.gte("created_at", startDate);
    }

    if (endDate) {
      const endDatePlusOne = new Date(endDate);
      endDatePlusOne.setDate(endDatePlusOne.getDate() + 1);
      query = query.lt("created_at", endDatePlusOne.toISOString());
    }

    // Handle search - order number search uses indexed pattern matching
    const searchUpper = search?.toUpperCase().trim() || "";
    const isOrderNumberSearch = search && (
      /^GL[AZ][A-Z0-9]{3}\d{6}$/.test(searchUpper) ||
      /^GL[AZ]\d+$/.test(searchUpper) ||
      searchUpper.startsWith("GLZ") ||
      searchUpper.startsWith("GLA")
    );
    
    if (search && isOrderNumberSearch) {
      query = query.ilike("order_number", `%${search}%`);
    } else if (search) {
      // For customer/vendor name/email search, use text search
      query = query.or(
        `customer_full_name.ilike.%${search}%,customer_email.ilike.%${search}%,customer_phone.ilike.%${search}%,vendor_store_name.ilike.%${search}%,vendor_email.ilike.%${search}%`
      );
    }

    // Keyset pagination: if cursor provided, use it
    // For proper keyset pagination, we need: WHERE (created_at, id) < (cursorCreatedAt, cursorId)
    // Since Supabase PostgREST has limitations, we use created_at as primary cursor
    // and filter exact matches in post-processing
    if (cursorCreatedAt && cursorId) {
      // Primary filter: created_at < cursorCreatedAt (covers most cases)
      query = query.lt("created_at", cursorCreatedAt);
    } else if (page > 1) {
      // Fallback: use OFFSET for backward compatibility
      // Note: For best performance, always use cursor from previous response
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);
    }

    const queryStartTime = performance.now();
    const { data: orders, error } = await query;
    const queryEndTime = performance.now();

    if (error) {
      console.error("Orders fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Post-process for keyset pagination: filter out cursor record if using cursor
    let ordersToProcess = orders || [];
    if (cursorCreatedAt && cursorId) {
      // Remove any orders that match the cursor exactly (shouldn't happen, but safety check)
      ordersToProcess = ordersToProcess.filter((o: any) => 
        !(o.created_at === cursorCreatedAt && o.id === cursorId)
      );
    }
    
    // Check if there's a next page
    const hasNextPage = ordersToProcess.length > limit;
    const ordersToReturn = hasNextPage ? ordersToProcess.slice(0, limit) : ordersToProcess;
    
    // Get last order for cursor
    const lastOrder = ordersToReturn[ordersToReturn.length - 1];
    const nextCursor = lastOrder ? {
      created_at: lastOrder.created_at,
      id: lastOrder.id,
    } : null;

    // Filter by payment status if needed (already in view, but filter client-side for now)
    let filteredOrders = ordersToReturn;
    if (paymentStatus && paymentStatus !== "all") {
      filteredOrders = ordersToReturn.filter((order: any) => {
        if (paymentStatus === "paid") {
          return order.payment_status === "completed";
        } else if (paymentStatus === "unpaid") {
          return order.payment_status === "pending" || !order.payment_status;
        } else {
          return order.payment_status === paymentStatus;
        }
      });
    }

    // Transform to match expected format (add nested structure for compatibility)
    const transformedOrders = filteredOrders.map((order: any) => ({
      id: order.id,
      order_number: order.order_number,
      created_at: order.created_at,
      updated_at: order.updated_at,
      status: order.status,
      total_amount: order.total_amount,
      commission_amount: order.commission_amount,
      vendor_payable: order.vendor_payable,
      settlement_id: order.settlement_id,
      settlement_status: order.settlement_status,
      payment_method_at_order_time: order.payment_method_at_order_time,
      plan_at_order_time: order.plan_at_order_time,
      items_count: order.items_count,
      vendor: {
        id: order.vendor_id,
        store_name: order.vendor_store_name,
        email: order.vendor_email,
      },
      customer: {
        id: order.customer_id,
        full_name: order.customer_full_name,
        email: order.customer_email,
        phone: order.customer_phone,
      },
      payments: order.payment_status ? [{
        status: order.payment_status,
      }] : [],
    }));

    // Get approximate count (fast, uses table stats when no filters)
    let total = 0;
    try {
      const { data: countData } = await supabase.rpc("get_orders_approximate_count", {
        p_vendor_id: vendorId || null,
        p_status: status && status !== "all" ? status : null,
        p_settlement_status: settlementStatus && settlementStatus !== "all" ? settlementStatus : null,
      });
      total = countData || 0;
    } catch (countError) {
      console.warn("Count query failed, using estimate:", countError);
      // Fallback: estimate based on returned data
      total = hasNextPage ? (page * limit) + 1 : (page - 1) * limit + filteredOrders.length;
    }

    const endTime = performance.now();
    const queryTime = queryEndTime - queryStartTime;
    const totalTime = endTime - startTime;

    // Log performance metrics
    console.log(`[Orders API] Query: ${queryTime.toFixed(2)}ms, Total: ${totalTime.toFixed(2)}ms, Rows: ${filteredOrders.length}, Payload: ~${JSON.stringify(transformedOrders).length} bytes`);

    return NextResponse.json({
      orders: transformedOrders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage,
      nextCursor,
      // Performance metrics (remove in production)
      _performance: {
        queryTime: queryTime.toFixed(2),
        totalTime: totalTime.toFixed(2),
        rowsReturned: filteredOrders.length,
      },
    });
  } catch (error: any) {
    console.error("Orders API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// Order number generation is handled by database trigger
// The database automatically generates unique sequential order numbers
// Format: GLZ-YYYYMMDD-000001 (date-based sequential)
// We set order_number to null to let the trigger handle it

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

    // Admin creates orders with Razorpay only; COD is not supported
    const isCOD = payment_method === "cod" || payment_method === "cash_on_delivery" || payment_method === PaymentGateway.CASH_ON_DELIVERY;
    if (isCOD) {
      return NextResponse.json(
        { error: "Cash on Delivery (COD) is not supported. Use Razorpay for all orders." },
        { status: 400 }
      );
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
      .select("id, store_name, subscription_plan, subscription_status, shipping_charge, free_shipping_threshold")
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

    // Calculate totals using vendor-specific shipping settings
    const shippingThreshold = vendor.free_shipping_threshold ?? 0;
    const shippingCharge = vendor.shipping_charge ?? 0;
    
    const shippingAmount = totalInclusivePrice > shippingThreshold ? 0 : shippingCharge;
    const discountAmount = 0;
    const totalAmount = totalInclusivePrice + shippingAmount - discountAmount;

    // Calculate commission using commission calculator (Razorpay only in admin)
    const commissionCalc = calculateCommission(
      totalAmount,
      vendor.subscription_plan,
      PaymentGateway.RAZORPAY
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

    // Admin: Razorpay only (COD already rejected above)
    const paymentGateway = PaymentGateway.RAZORPAY;

    // Create order
    // Let database trigger generate order number (prevents race conditions)
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        order_number: null, // Database trigger will generate unique order number
        customer_id: customer_id,
        vendor_id: vendor_id,
        status: OrderStatus.PENDING,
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

    // 5. Create payment record (Razorpay/online only in admin)
    const paymentData: any = {
      order_id: order.id,
      amount: totalAmount,
      status: PaymentStatus.PENDING,
      gateway: paymentGateway,
      payment_mode: "PRE-PAID",
      payment_method: null,
      gateway_order_id: null,
    };

    const { data: createdPayment, error: paymentError } = await supabase
      .from("payments")
      .insert(paymentData)
      .select()
      .single();

    if (paymentError || !createdPayment) {
      console.error("Payment creation error:", paymentError);
      await supabase.from("order_items").delete().eq("order_id", order.id);
      await supabase.from("orders").delete().eq("id", order.id);
      return NextResponse.json({ error: `Failed to create payment record: ${paymentError?.message || "Unknown error"}` }, { status: 500 });
    }

    let payment = createdPayment;
    let paymentLinkId: string | null = null;
    let paymentLinkUrl: string | null = null;

    // 6. If Razorpay, create payment link and update payment record
    if (paymentGateway === PaymentGateway.RAZORPAY) {
      try {
        const amountInPaise = Math.round(totalAmount * 100);
        const customerPhone = customer.phone || shipping_address.phone;
        const customerName = customer.full_name || "Customer";
        
        if (!customerPhone) {
          // Rollback payment as well
          await supabase.from("payments").delete().eq("id", payment.id);
          await supabase.from("order_items").delete().eq("order_id", order.id);
          await supabase.from("orders").delete().eq("id", order.id);
          return NextResponse.json({ 
            error: "Customer phone number is required for Razorpay payment links" 
          }, { status: 400 });
        }

        // Build callback URL pointing to the customer application
        const customerAppUrl = process.env.NEXT_PUBLIC_CUSTOMER_APP_URL || "https://glanzcostumes.com";
        const callbackUrl = `${customerAppUrl}/orders/${order.id}`;

        const paymentLinkResult = await createRazorpayPaymentLink(
          amountInPaise,
          customer.email,
          customerName,
          customerPhone,
          `Payment for Order ${order.order_number}`,
          order.id,
          callbackUrl
        );

        if (!paymentLinkResult.success || !paymentLinkResult.paymentLink) {
          console.error("Failed to create Razorpay payment link:", paymentLinkResult.error);
          await supabase.from("payments").delete().eq("id", payment.id);
          await supabase.from("order_items").delete().eq("order_id", order.id);
          await supabase.from("orders").delete().eq("id", order.id);
          return NextResponse.json({ 
            error: `Failed to create Razorpay payment link: ${paymentLinkResult.error || "Unknown error"}` 
          }, { status: 500 });
        }

        paymentLinkId = paymentLinkResult.payment_link_id;
        paymentLinkUrl = paymentLinkResult.short_url;

        // Update payment record with gateway_order_id
        const { data: updatedPayment, error: updateError } = await supabase
          .from("payments")
          .update({ gateway_order_id: paymentLinkId })
          .eq("id", payment.id)
          .select()
          .single();
        
        if (!updateError && updatedPayment) {
          payment = updatedPayment;
        }

        console.log("Razorpay payment link created and payment record updated:", {
          paymentLinkId,
          paymentLinkUrl,
        });
      } catch (razorpayError: any) {
        console.error("Razorpay integration error:", razorpayError);
        await supabase.from("payments").delete().eq("id", payment.id);
        await supabase.from("order_items").delete().eq("order_id", order.id);
        await supabase.from("orders").delete().eq("id", order.id);
        return NextResponse.json({ 
          error: `Failed to initialize Razorpay payment: ${razorpayError.message || "Unknown error"}` 
        }, { status: 500 });
      }
    }

    // 7. Save address to customer's permanent address book for future use
    try {
      // Check if similar address already exists to avoid duplicates
      const { data: existingAddresses } = await supabase
        .from("addresses")
        .select("id")
        .eq("user_id", customer_id)
        .eq("address_line1", shippingAddressSnapshot.address_line1)
        .eq("pincode", shippingAddressSnapshot.pincode)
        .limit(1);

      if (!existingAddresses || existingAddresses.length === 0) {
        console.log("Saving new permanent address for customer:", customer_id);
        
        // Check if customer has any addresses to determine if this should be default
        const { count: addressCount } = await supabase
          .from("addresses")
          .select("id", { count: 'exact', head: true })
          .eq("user_id", customer_id);

        await supabase
          .from("addresses")
          .insert({
            user_id: customer_id,
            ...shippingAddressSnapshot,
            is_active: true,
            is_default: addressCount === 0 // Make default if it's their first address
          });
      } else {
        console.log("Duplicate address found, skipping permanent save");
      }
    } catch (addrError) {
      console.error("Failed to save permanent address (non-fatal):", addrError);
      // We don't fail the order if just address saving fails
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
