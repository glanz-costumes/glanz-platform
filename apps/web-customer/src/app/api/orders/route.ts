/**
 * Orders API Route
 * Handles POST (create order) and GET (list orders) requests
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createOrder, getOrders } from "@glanz/supabase-client";
import { OrderStatus, PaymentGateway, PaymentStatus } from "@glanz/contracts";

// Generate order number
function generateOrderNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `GLZ-${timestamp}-${random}`;
}

export async function POST(request: NextRequest) {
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

        // Get user profile
        const { data: userProfile } = await supabase
            .from("users")
            .select("id")
            .eq("id", authUser.id)
            .single();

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
        let subtotal = 0;
        let vendorId: string | null = null;
        const orderItemsData: any[] = [];

        for (const item of items) {
            const { data: product, error: productError } = await supabase
                .from("products")
                .select("id, name, base_price, primary_image_url, vendor_id")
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
            let variantName = null;
            let variantImage = product.primary_image_url;

            // Get variant details if provided
            if (item.variant_id) {
                const { data: variant, error: variantError } = await supabase
                    .from("product_variants")
                    .select("id, price, name, size, color, image_url")
                    .eq("id", item.variant_id)
                    .eq("product_id", item.product_id)
                    .single();

                if (!variantError && variant) {
                    variantPrice = variant.price;
                    variantName = [variant.size, variant.color].filter(Boolean).join(" / ") || null;
                    variantImage = variant.image_url || variantImage;
                }
            }

            const itemTotal = variantPrice * item.quantity;
            subtotal += itemTotal;

            orderItemsData.push({
                product_id: item.product_id,
                variant_id: item.variant_id || null,
                product_name: product.name,
                variant_name: variantName,
                product_image_url: variantImage,
                unit_price: variantPrice,
                quantity: item.quantity,
                total_price: itemTotal,
            });
        }

        if (!vendorId) {
            return NextResponse.json({ error: "Vendor ID not found" }, { status: 400 });
        }

        // Calculate totals
        const shippingAmount = subtotal > 1999 ? 0 : 99;
        const taxAmount = subtotal * 0.18; // 18% GST
        const discountAmount = 0; // Can be calculated from coupons later
        const commissionAmount = subtotal * 0.1; // 10% platform commission
        const totalAmount = subtotal + shippingAmount + taxAmount - discountAmount;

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
                status: OrderStatus.PENDING,
                total_amount: totalAmount,
                subtotal: subtotal,
                tax_amount: taxAmount,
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
            return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
        }

        // Create order items
        const orderItems = orderItemsData.map((item) => ({
            ...item,
            order_id: order.id,
        }));

        const { error: itemsError } = await supabase.from("order_items").insert(orderItems);

        if (itemsError) {
            console.error("Order items creation error:", itemsError);
            // Rollback order (optional - depends on your requirements)
            return NextResponse.json({ error: "Failed to create order items" }, { status: 500 });
        }

        // Create payment record
        // Handle bank_transfer as string, otherwise use PaymentGateway enum
        const paymentGateway = 
            payment_method === "bank_transfer" 
                ? "bank_transfer"
                : payment_method === PaymentGateway.CASH_ON_DELIVERY
                ? PaymentGateway.CASH_ON_DELIVERY
                : PaymentGateway.CASH_ON_DELIVERY; // Default to COD

        const { data: payment, error: paymentError } = await supabase
            .from("payments")
            .insert({
                order_id: order.id,
                amount: totalAmount,
                status: PaymentStatus.PENDING,
                gateway: paymentGateway,
            })
            .select()
            .single();

        if (paymentError || !payment) {
            console.error("Payment creation error:", paymentError);
            // Order is created but payment record failed - this is a problem
            // In production, you might want to handle this differently
        }

        // For Razorpay, you would generate payment URL here
        // For now, we'll return the order and payment info
        // Payment gateway integration would go here

        return NextResponse.json({
            order,
            payment: payment || null,
            payment_url: null, // Will be set when payment gateway is integrated
        });
    } catch (error: any) {
        console.error("Order creation error:", error);
        return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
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
            status ? { status: status as any } : {},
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
    } catch (error: any) {
        console.error("Orders GET error:", error);
        return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
    }
}

