/**
 * Orders API Route
 * Handles POST (create order) and GET (list orders) requests
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getOrders } from "@glanz/supabase-client";
import { OrderStatus, PaymentGateway, PaymentStatus } from "@glanz/contracts";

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

export async function POST(request: NextRequest) {
    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!serviceRoleKey) {
            console.error("SUPABASE_SERVICE_ROLE_KEY is missing");
            return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
        }

        // Admin client for bypassing RLS on inserts
        const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
            },
        });

        const cookieStore = await cookies();
        const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options);
                    });
                },
            },
        });

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get user profile
        const { data: userProfile } = await supabase.from("users").select("id").eq("id", authUser.id).single();

        if (!userProfile) {
            return NextResponse.json({ error: "User profile not found" }, { status: 404 });
        }

        const body = await request.json();
        const { items, shipping_address_id, customer_notes, payment_method } = body;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: "Order items are required" }, { status: 400 });
        }

        if (!shipping_address_id) {
            return NextResponse.json({ error: "Shipping address is required" }, { status: 400 });
        }

        // Get shipping address
        const { data: address, error: addressError } = await supabase
            .from("addresses")
            .select("*")
            .eq("id", shipping_address_id)
            .eq("user_id", authUser.id)
            .single();

        if (addressError || !address) {
            return NextResponse.json({ error: "Invalid shipping address" }, { status: 400 });
        }

        // Fetch product details and calculate totals
        let subtotalExclusive = 0;
        let totalTaxAmount = 0;
        let totalInclusivePrice = 0;
        let vendorId: string | null = null;
        const orderItemsData: OrderItemInsert[] = [];

        for (const item of items) {
            const { data: product, error: productError } = await supabase
                .from("products")
                .select("id, name, base_price, compare_at_price, primary_image_url, vendor_id")
                .eq("id", item.product_id)
                .single();

            if (productError || !product) {
                return NextResponse.json({ error: `Product ${item.product_id} not found` }, { status: 400 });
            }

            // Set vendor ID (assuming all items are from same vendor for now)
            if (!vendorId) {
                vendorId = product.vendor_id;
            }

            let variantPrice = product.base_price;
            let variantOriginalPrice = product.compare_at_price;
            let variantName = null;
            let variantImage = product.primary_image_url;

            // Get variant details if provided
            if (item.variant_id) {
                const { data: variant, error: variantError } = await supabase
                    .from("product_variants")
                    .select("id, price, compare_at_price, name, size, color, image_url")
                    .eq("id", item.variant_id)
                    .eq("product_id", item.product_id)
                    .single();

                if (variantError || !variant) {
                    return NextResponse.json(
                        { error: `Variant ${item.variant_id} not found for product ${item.product_id}` },
                        { status: 400 }
                    );
                }

                variantPrice = variant.price;
                variantOriginalPrice = variant.compare_at_price || product.compare_at_price; // Fallback to product compare_at if variant doesn't have one (optional logic, but usually variant overrides)
                variantName = [variant.size, variant.color].filter(Boolean).join(" / ") || null;
                variantImage = variant.image_url || variantImage;
            }

            const itemTotalInclusive = variantPrice * item.quantity;
            totalInclusivePrice += itemTotalInclusive;

            // Calculate tax component for this item
            // Price is tax inclusive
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

        if (!vendorId) {
            return NextResponse.json({ error: "Vendor ID not found" }, { status: 400 });
        }

        // Determine payment gateway early for status and payment record
        const paymentGateway = Object.values(PaymentGateway).includes(payment_method as PaymentGateway)
            ? payment_method
            : PaymentGateway.CASH_ON_DELIVERY;

        // Calculate totals
        // Calculate totals
        const shippingAmount = totalInclusivePrice > 1999 ? 0 : 99;
        const discountAmount = 0; // Can be calculated from coupons later
        const commissionAmount = subtotalExclusive * 0.1; // 10% platform commission (on base amount)

        // Total amount is sum of inclusive prices + shipping - discount
        // We ensure subtotal (exclusive) + tax + shipping = total
        const totalAmount = totalInclusivePrice + shippingAmount - discountAmount;

        // Create shipping address snapshot
        const shippingAddressSnapshot = {
            full_name: address.full_name,
            phone: address.phone,
            address_line1: address.address_line1,
            address_line2: address.address_line2,
            landmark: address.landmark,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            country: address.country,
        };

        // Create order
        const orderNumber = generateOrderNumber();
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .insert({
                order_number: orderNumber,
                customer_id: authUser.id,
                vendor_id: vendorId,
                status: paymentGateway === PaymentGateway.CASH_ON_DELIVERY ? OrderStatus.PLACED : OrderStatus.PENDING,
                total_amount: totalAmount,
                subtotal: subtotalExclusive,
                tax_amount: totalTaxAmount,
                shipping_amount: shippingAmount,
                discount_amount: discountAmount,
                commission_amount: commissionAmount,
                shipping_address_id: shipping_address_id,
                shipping_address: shippingAddressSnapshot,
                customer_notes: customer_notes || null,
            })
            .select()
            .single();

        if (orderError || !order) {
            console.error("Order creation error:", orderError);
            return NextResponse.json(
                { error: `Failed to create order: ${orderError?.message || "Unknown error"}` },
                { status: 500 }
            );
        }

        // Create order items
        const orderItems = orderItemsData.map((item) => ({
            ...item,
            order_id: order.id,
        }));

        // Use admin client to bypass RLS for order items insertion
        const { error: itemsError } = await supabaseAdmin.from("order_items").insert(orderItems);

        if (itemsError) {
            console.error("Order items creation error:", itemsError);
            // Rollback order (optional - depends on your requirements)
            // Attempt to delete the created order since items failed
            await supabase.from("orders").delete().eq("id", order.id);
            return NextResponse.json({ error: `Failed to create order items: ${itemsError.message}` }, { status: 500 });
        }

        // Create payment record
        const { data: payment, error: paymentError } = await supabaseAdmin
            .from("payments")
            .insert({
                order_id: order.id,
                amount: totalAmount,
                status: PaymentStatus.PENDING,
                gateway: paymentGateway,
                payment_mode: paymentGateway === PaymentGateway.CASH_ON_DELIVERY ? "POST-PAID" : "PRE-PAID",
                payment_method: paymentGateway === PaymentGateway.CASH_ON_DELIVERY ? "COD" : null,
            })
            .select()
            .single();

        if (paymentError || !payment) {
            console.error("Payment creation error:", paymentError);
            throw new Error(`Failed to create payment record: ${paymentError?.message || "Unknown error"}`);
        }

        // For Razorpay, generate a Razorpay order
        let razorpayOrderId = null;
        if (paymentGateway === PaymentGateway.RAZORPAY) {
            try {
                const edgeFunctionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/razorpay`;
                const edgeResponse = await fetch(edgeFunctionUrl, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
                    },
                    body: JSON.stringify({
                        action: "create_order",
                        amount: totalAmount,
                        currency: "INR",
                        receipt: order.order_number,
                    }),
                });

                if (edgeResponse.ok) {
                    const razorpayOrder = await edgeResponse.json();
                    razorpayOrderId = razorpayOrder.id;

                    // Update payment record with gateway_order_id
                    await supabaseAdmin.from("payments").update({ gateway_order_id: razorpayOrderId }).eq("id", payment.id);
                } else {
                    const edgeError = await edgeResponse.text();
                    console.error("Razorpay Edge Function error:", edgeError);
                    // We could return this to the frontend if we want to be more specific
                    // For security, we'll keep it as a generic logged error for now but ensure we don't proceed
                }
            } catch (err: unknown) {
                console.error("Failed to create Razorpay order:", err);
            }
        }

        if (paymentGateway === PaymentGateway.RAZORPAY && !razorpayOrderId) {
            // Rollback: Delete the created order to avoid zombie orders
            console.error("Rolling back order due to Razorpay failure", order.id);
            await supabaseAdmin.from("orders").delete().eq("id", order.id);

            return NextResponse.json(
                {
                    error: "Failed to initialize Razorpay order. Please check server logs or ensure the Edge Function is deployed and configured correctly.",
                },
                { status: 500 }
            );
        }

        return NextResponse.json({
            order,
            payment: { ...payment, gateway_order_id: razorpayOrderId },
            razorpay_order_id: razorpayOrderId,
        });
    } catch (error: unknown) {
        console.error("Order creation error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal server error" }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        const cookieStore = await cookies();
        const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options);
                    });
                },
            },
        });

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "20");

        const { data: orders, error } = await getOrders(
            supabase,
            authUser.id,
            status ? { status: status as OrderStatus } : {},
            limit,
            (page - 1) * limit
        );

        if (error) {
            return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
        }

        // Get order items and payments for each order
        const ordersWithDetails = await Promise.all(
            (orders || []).map(async (order) => {
                const [itemsResult, paymentsResult] = await Promise.all([
                    supabase.from("order_items").select("*").eq("order_id", order.id),
                    supabase.from("payments").select("*").eq("order_id", order.id),
                ]);

                return {
                    ...order,
                    order_items: itemsResult.data || [],
                    payments: paymentsResult.data || [],
                };
            })
        );

        return NextResponse.json({
            orders: ordersWithDetails,
            page,
            limit,
            total: ordersWithDetails.length, // In production, get total count from query
        });
    } catch (error: unknown) {
        console.error("Orders GET error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal server error" }, { status: 500 });
    }
}
