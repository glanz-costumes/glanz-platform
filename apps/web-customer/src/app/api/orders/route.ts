/**
 * Orders API Route
 * Handles POST (create order) and GET (list orders) requests
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getOrders } from "@glanz/supabase-client";
import { OrderStatus, PaymentGateway, PaymentStatus } from "@glanz/contracts";
import { sendOrderEmail } from "@/lib/email";
import { logger } from "@/lib/logger";
import { CreateOrderSchema } from "@/lib/validations/zod-schemas";

// Order number generation is handled by database trigger
// The database automatically generates unique sequential order numbers
// Format: GLZ-YYYYMMDD-000001 (date-based sequential)
// We set order_number to null to let the trigger handle it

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
        
        // Validate request body
        const validationResult = CreateOrderSchema.safeParse(body);
        if (!validationResult.success) {
            logger.warn("Invalid order creation request", { 
                errors: validationResult.error.issues,
                userId: authUser.id 
            });
            return NextResponse.json({ 
                error: "Invalid request data", 
                details: validationResult.error.format() 
            }, { status: 400 });
        }

        const { items, shipping_address_id, customer_notes, payment_method, coupon_id, idempotency_key } = validationResult.data;

        // Use the Universal Order Creation RPC (create_order_v2) 
        // This handles: Stock checks, Tax, Commissions, and now Spin Wheel Coupons atomically.
        const { data: rpcResult, error: rpcError } = await supabase.rpc("create_order_v2", {
            p_user_id: authUser.id,
            p_address_id: shipping_address_id,
            p_payment_gateway: payment_method,
            p_items: items,
            p_idempotency_key: idempotency_key || null,
            p_customer_notes: customer_notes || null,
            p_coupon_id: coupon_id || null,
        });

        if (rpcError || !rpcResult) {
            console.error("RPC Order Creation Error:", rpcError);
            return NextResponse.json({ 
                error: rpcError?.message || "Failed to create order via database transaction." 
            }, { status: 400 });
        }

        const order = rpcResult;
        const totalAmount = order.total_amount;
        const paymentGateway = payment_method as PaymentGateway;

        // Create payment record
        const { data: payment, error: paymentError } = await supabaseAdmin
            .from("payments")
            .insert({
                order_id: order.id,
                amount: totalAmount,
                status: PaymentStatus.PENDING,
                gateway: paymentGateway,
                payment_mode: "PRE-PAID",
                payment_method: null,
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
                        order_id: order.id,
                    }),
                });

                if (edgeResponse.ok) {
                    const razorpayOrder = await edgeResponse.json();
                    razorpayOrderId = razorpayOrder.id;
                    console.log("Razorpay Order Created:", razorpayOrderId);

                    // Update payment record with gateway_order_id
                    await supabaseAdmin.from("payments").update({ gateway_order_id: razorpayOrderId }).eq("id", payment.id);
                } else {
                    const edgeError = await edgeResponse.text();
                    console.error("Razorpay Edge Function error response:", edgeError);
                    throw new Error(`Payment gateway error: ${edgeError}`);
                }
            } catch (err: unknown) {
                console.error("Failed to create Razorpay order:", err);
                // If it's the error we just threw, rethrow it
                if (err instanceof Error && err.message.includes("Payment gateway error")) {
                    throw err;
                }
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
                { status: 500 },
            );
        }

        return NextResponse.json({
            order,
            orderId: order.id, // Add orderId for frontend compatibility
            payment: { ...payment, gateway_order_id: razorpayOrderId },
            razorpay_order_id: razorpayOrderId,
        });
    } catch (error: unknown) {
        logger.error("Order creation unexpected error", error as Error);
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
        const search = searchParams.get("search") || searchParams.get("q");
        const statusParam = searchParams.get("status");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "8");
        const offset = (page - 1) * limit;

        // Parse status filters (support CSV)
        let statusFilters: string[] = [];
        if (statusParam) {
            statusFilters = statusParam.split(",").filter(Boolean);
        }

        // Build robust query with search and filters
        // We use !inner join on order_items to allow searching by product name
        let query = supabase
            .from("orders")
            .select(`
                *,
                order_items!inner (*),
                payments (*)
            `, { count: "exact" })
            .eq("customer_id", authUser.id);

        // Apply Status Filter
        if (statusFilters.length > 0) {
            query = query.in("status", statusFilters);
        }

        // Apply Search Filter (Order Number OR Product Name)
        if (search) {
            query = query.or(`order_number.ilike.%${search}%,order_items.product_name.ilike.%${search}%`);
        }

        // Pagination and Ordering
        query = query.order("created_at", { ascending: false }).range(offset, offset + limit - 1);

        const { data: orders, error, count } = await query;

        if (error) {
            console.error("Error fetching orders:", error);
            return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
        }

        return NextResponse.json({
            orders: orders || [],
            page,
            limit,
            totalCount: count || 0,
            hasMore: count ? offset + (orders?.length || 0) < count : false,
        });
    } catch (error: unknown) {
        console.error("Orders GET error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal server error" }, { status: 500 });
    }
}
