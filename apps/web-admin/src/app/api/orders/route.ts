/**
 * Orders API
 * GET /api/orders - List orders with filters
 * POST /api/orders - Create a new order (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { OrderStatus, PaymentGateway, PaymentStatus } from "@glanz/contracts";
import { calculateCommission } from "@/lib/commission-calculator";
import { createRazorpayOrder, createRazorpayPaymentLink } from "@/lib/razorpay-client";
import { sendEmail } from "@glanz/email";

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

// Generate order number
function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `GLZ-${timestamp}-${random}`;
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
      .select("id, email, full_name")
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
    const orderNumber = generateOrderNumber();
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
    let razorpayOrderId: string | null = null;
    let paymentLink: string | null = null;
    
    if (paymentGateway === PaymentGateway.RAZORPAY) {
      try {
        // Create Razorpay order (amount in paise)
        const amountInPaise = Math.round(totalAmount * 100);
        const razorpayOrderResult = await createRazorpayOrder(
          amountInPaise,
          orderNumber,
          "INR",
          {
            order_id: order.id,
            order_number: orderNumber,
            customer_id: customer_id,
            vendor_id: vendor_id,
          }
        );

        if (!razorpayOrderResult.success || !razorpayOrderResult.order) {
          console.error("Failed to create Razorpay order:", razorpayOrderResult.error);
          // Rollback order and items
          await supabase.from("order_items").delete().eq("order_id", order.id);
          await supabase.from("orders").delete().eq("id", order.id);
          return NextResponse.json({ 
            error: `Failed to create Razorpay order: ${razorpayOrderResult.error || "Unknown error"}` 
          }, { status: 500 });
        }

        razorpayOrderId = razorpayOrderResult.order.id;

        // Create payment link and send to customer email
        const paymentLinkResult = await createRazorpayPaymentLink(
          razorpayOrderId,
          customer.email,
          customer.full_name || undefined,
          customer.phone || shipping_address.phone || undefined,
          `Payment for Order ${orderNumber}`
        );

        if (!paymentLinkResult.success || !paymentLinkResult.invoice) {
          console.error("Failed to create Razorpay payment link:", paymentLinkResult.error);
          console.error("Payment link creation details:", {
            razorpayOrderId,
            customerEmail: customer.email,
            customerName: customer.full_name,
            error: paymentLinkResult.error,
            error_code: paymentLinkResult.error_code,
          });
          // Continue anyway - order is created, payment link can be created later
        } else {
          paymentLink = paymentLinkResult.payment_link || null;
          console.log("Razorpay payment link created successfully:", {
            invoiceId: paymentLinkResult.invoice.id,
            paymentLink,
            customerEmail: customer.email,
          });

          // Send payment link email to customer
          try {
            const emailSubject = `Payment Link for Your Order ${orderNumber} - Glanz Costumes`;
            const emailHtml = `
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Payment Link</title>
              </head>
              <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                  <h1 style="color: white; margin: 0;">Glanz Costumes</h1>
                </div>
                <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                  <h2 style="color: #333; margin-top: 0;">Payment Required for Order ${orderNumber}</h2>
                  <p>Dear ${customer.full_name || "Customer"},</p>
                  <p>Thank you for your order! To complete your purchase, please click the link below to make your payment:</p>
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${paymentLink}" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Pay Now</a>
                  </div>
                  <p style="font-size: 12px; color: #666;">Or copy and paste this link in your browser:</p>
                  <p style="font-size: 12px; color: #667eea; word-break: break-all;">${paymentLink}</p>
                  <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666;">
                    <strong>Order Details:</strong><br>
                    Order Number: ${orderNumber}<br>
                    Total Amount: ₹${totalAmount.toFixed(2)}<br>
                    Payment Link expires in 7 days.
                  </p>
                  <p style="font-size: 12px; color: #666; margin-top: 20px;">
                    If you have any questions, please contact our support team.
                  </p>
                </div>
              </body>
              </html>
            `;
            const emailText = `
Payment Required for Order ${orderNumber}

Dear ${customer.full_name || "Customer"},

Thank you for your order! To complete your purchase, please use the payment link below:

${paymentLink}

Order Details:
- Order Number: ${orderNumber}
- Total Amount: ₹${totalAmount.toFixed(2)}
- Payment Link expires in 7 days.

If you have any questions, please contact our support team.

Best regards,
Glanz Costumes Team
            `;

            const emailResult = await sendEmail({
              to: customer.email,
              subject: emailSubject,
              html: emailHtml,
              text: emailText,
            });

            if (!emailResult.success) {
              console.error("Failed to send payment link email via Resend:", emailResult.error);
              console.error("Email details:", { 
                to: customer.email, 
                subject: emailSubject, 
                paymentLink,
                fromEmail: process.env.RESEND_FROM_EMAIL || "default"
              });
            } else {
              console.log("Payment link email sent successfully via Resend. Message ID:", emailResult.messageId);
            }
          } catch (emailError: any) {
            console.error("Error sending payment link email:", emailError);
            console.error("Email error details:", {
              message: emailError?.message,
              stack: emailError?.stack,
              customerEmail: customer.email,
              paymentLink,
            });
            // Don't fail the order creation if email fails
          }
        }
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

    // Add Razorpay order ID if created
    if (razorpayOrderId) {
      paymentData.gateway_order_id = razorpayOrderId;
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
      payment_link: paymentLink || undefined,
    });
  } catch (error: any) {
    console.error("Create order API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
