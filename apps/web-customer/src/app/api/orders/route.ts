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

// Order number generation is handled by database trigger
// The database automatically generates unique sequential order numbers
// Format: GLZ-YYYYMMDD-000001 (date-based sequential)
// We set order_number to null to let the trigger handle it

// Helper function to get tax configuration from platform settings
async function getTaxConfiguration(supabaseAdmin: SupabaseClient) {
    try {
        const { data, error } = await supabaseAdmin
            .from("platform_settings")
            .select("setting_value")
            .eq("setting_key", "tax_configuration")
            .eq("is_active", true)
            .single();

        if (error || !data) {
            // Return default tax configuration if not found
            return {
                gst_enabled: true,
                default_gst_rate: 18.0,
                tax_calculation_method: "inclusive",
                vendor_tax_rules: {
                    apply_gst: true,
                    gst_on_commission: false,
                    gst_on_shipping: true,
                },
            };
        }

        return data.setting_value;
    } catch (error) {
        console.error("Error fetching tax configuration:", error);
        // Return default on error
        return {
            gst_enabled: true,
            default_gst_rate: 18.0,
            tax_calculation_method: "inclusive",
            vendor_tax_rules: {
                apply_gst: true,
                gst_on_commission: false,
                gst_on_shipping: true,
            },
        };
    }
}

// Helper function to get commission rate from platform settings
async function getCommissionRate(
    supabaseAdmin: SupabaseClient,
    subscriptionPlan: string,
    paymentMethod: string,
): Promise<number> {
    try {
        const { data, error } = await supabaseAdmin
            .from("platform_settings")
            .select("setting_value")
            .eq("setting_key", "commission_matrix")
            .eq("is_active", true)
            .single();

        if (error || !data) {
            return 10.0; // Default commission
        }

        const commissionMatrix = data.setting_value;

        // Normalize plan key
        let planKey = subscriptionPlan?.toLowerCase() || "free";
        if (planKey === "basic") planKey = "free";
        if (planKey === "pro") planKey = "base";
        if (planKey === "enterprise") planKey = "growth";

        // Normalize payment method key
        let paymentKey = paymentMethod?.toLowerCase() || "cod";
        if (["upi", "razorpay", "stripe", "paytm", "phonepe", "googlepay", "gpay"].includes(paymentKey)) {
            paymentKey = "upi";
        } else if (["bank", "bank_transfer", "neft", "rtgs", "imps"].includes(paymentKey)) {
            paymentKey = "bank";
        } else if (["cod", "cash_on_delivery", "cash", "cashondelivery"].includes(paymentKey)) {
            paymentKey = "cod";
        }

        // Get commission rate from matrix
        const rate = commissionMatrix?.[planKey]?.[paymentKey];
        return rate !== undefined && rate !== null ? parseFloat(rate) : 10.0;
    } catch (error) {
        console.error("Error fetching commission rate:", error);
        return 10.0; // Default commission
    }
}

// Tax configuration interface
interface TaxConfiguration {
    gst_enabled: boolean;
    default_gst_rate: number;
    tax_calculation_method: string;
    vendor_tax_rules?: {
        apply_gst?: boolean;
        gst_on_commission?: boolean;
        gst_on_shipping?: boolean;
    };
}

// Helper function to calculate tax for an item
function calculateItemTax(
    price: number,
    quantity: number,
    taxConfig: TaxConfiguration,
): { taxAmount: number; baseAmount: number; taxRate: number } {
    if (!taxConfig.gst_enabled || !taxConfig.vendor_tax_rules?.apply_gst) {
        return { taxAmount: 0, baseAmount: price * quantity, taxRate: 0 };
    }

    // Get tax rate - use default if no specific rate is found
    const taxRate = taxConfig.default_gst_rate / 100;

    // Price is tax inclusive
    const totalInclusive = price * quantity;
    const taxAmount = totalInclusive - totalInclusive / (1 + taxRate);
    const baseAmount = totalInclusive - taxAmount;

    return {
        taxAmount: Math.round(taxAmount * 100) / 100,
        baseAmount: Math.round(baseAmount * 100) / 100,
        taxRate: taxConfig.default_gst_rate,
    };
}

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

        // Fetch tax configuration and vendor details
        const [taxConfig, vendorData] = await Promise.all([
            getTaxConfiguration(supabaseAdmin),
            (async () => {
                // First, get vendor ID from first product
                const { data: firstProduct } = await supabase
                    .from("products")
                    .select("vendor_id")
                    .eq("id", items[0].product_id)
                    .single();

                if (!firstProduct?.vendor_id) {
                    return null;
                }

                // Get vendor details including subscription plan
                const { data: vendor } = await supabaseAdmin
                    .from("vendors")
                    .select("id, subscription_plan")
                    .eq("id", firstProduct.vendor_id)
                    .single();

                return vendor;
            })(),
        ]);

        if (!vendorData) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 400 });
        }

        const vendorId = vendorData.id;
        const vendorSubscriptionPlan = vendorData.subscription_plan || "free";

        // Fetch product details and calculate totals
        let subtotalExclusive = 0;
        let totalTaxAmount = 0;
        let totalInclusivePrice = 0;
        const orderItemsData: OrderItemInsert[] = [];

        for (const item of items) {
            const { data: product, error: productError } = await supabase
                .from("products")
                .select("id, name, base_price, compare_at_price, primary_image_url, vendor_id, total_stock")
                .eq("id", item.product_id)
                .single();

            if (productError || !product) {
                return NextResponse.json({ error: `Product ${item.product_id} not found` }, { status: 400 });
            }

            // Verify all items are from the same vendor
            if (product.vendor_id !== vendorId) {
                return NextResponse.json({ error: "All items must be from the same vendor" }, { status: 400 });
            }

            let variantPrice = product.base_price;
            let variantOriginalPrice = product.compare_at_price;
            let variantName = null;
            let variantImage = product.primary_image_url;

            // Get variant details if provided
            if (item.variant_id) {
                const { data: variant, error: variantError } = await supabase
                    .from("product_variants")
                    .select("id, price, compare_at_price, name, size, color, image_url, stock_quantity")
                    .eq("id", item.variant_id)
                    .eq("product_id", item.product_id)
                    .single();

                if (variantError || !variant) {
                    return NextResponse.json(
                        { error: `Variant ${item.variant_id} not found for product ${item.product_id}` },
                        { status: 400 },
                    );
                }

                variantPrice = variant.price;
                variantOriginalPrice = variant.compare_at_price || product.compare_at_price;
                variantName = [variant.size, variant.color].filter(Boolean).join(" / ") || null;
                variantImage = variant.image_url || variantImage;

                // Validate Variant Stock
                if (item.quantity > (variant.stock_quantity || 0)) {
                    return NextResponse.json(
                        {
                            error: `Insufficient stock for ${product.name} (${variantName}). Available: ${variant.stock_quantity || 0}, Requested: ${item.quantity}`,
                        },
                        { status: 400 },
                    );
                }
            } else {
                // Validate Product Stock (only if no variant selected, or generally check total stock)
                // If the product tracks inventory and has no variants (or treating as simple product)
                // For products with variants, total_stock should be sum of variants,
                // but checking total_stock is safe for both cases if we rely on it being accurate.
                // However, usually specific variant check is enough for variant products.
                // For simple products (no variant_id), we MUST check total_stock.

                // If no variant_id is provided, we assume it's a simple product selection
                if (item.quantity > (product.total_stock || 0)) {
                    return NextResponse.json(
                        {
                            error: `Insufficient stock for ${product.name}. Available: ${product.total_stock || 0}, Requested: ${item.quantity}`,
                        },
                        { status: 400 },
                    );
                }
            }

            // Also check total product stock as a safety net (since the trigger updates both)
            if (item.quantity > (product.total_stock || 0)) {
                return NextResponse.json(
                    {
                        error: `Insufficient total stock for ${product.name}. Available: ${product.total_stock || 0}, Requested: ${item.quantity}`,
                    },
                    { status: 400 },
                );
            }

            // Calculate tax dynamically from settings
            const { taxAmount, baseAmount } = calculateItemTax(variantPrice, item.quantity, taxConfig);

            const itemTotalInclusive = variantPrice * item.quantity;
            totalInclusivePrice += itemTotalInclusive;
            totalTaxAmount += taxAmount;
            subtotalExclusive += baseAmount;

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

        // Determine payment gateway early for status and payment record
        const paymentGateway = Object.values(PaymentGateway).includes(payment_method as PaymentGateway)
            ? payment_method
            : PaymentGateway.CASH_ON_DELIVERY;

        // Calculate shipping (apply GST on shipping if configured)
        const shippingAmount = totalInclusivePrice > 1999 ? 0 : 99;
        let shippingTax = 0;
        if (taxConfig.vendor_tax_rules?.gst_on_shipping && shippingAmount > 0) {
            const shippingTaxRate = taxConfig.default_gst_rate / 100;
            shippingTax = shippingAmount - shippingAmount / (1 + shippingTaxRate);
        }

        const discountAmount = 0; // Can be calculated from coupons later

        // Total amount is sum of inclusive prices + shipping (with tax if applicable) - discount
        // We ensure subtotal (exclusive) + tax + shipping + shipping tax = total
        const totalAmount = totalInclusivePrice + shippingAmount - discountAmount;

        // Calculate commission dynamically from settings
        // Map payment gateway to payment method string for commission lookup
        // The database constraint allows: 'upi', 'bank', 'cod', 'razorpay', 'stripe', 'cash_on_delivery'
        let paymentMethodForCommission = "cod";
        if (paymentGateway === PaymentGateway.RAZORPAY) {
            paymentMethodForCommission = "razorpay";
        } else if (paymentGateway === PaymentGateway.STRIPE) {
            paymentMethodForCommission = "stripe";
        } else if (paymentGateway === PaymentGateway.CASH_ON_DELIVERY) {
            paymentMethodForCommission = "cash_on_delivery";
        }

        const commissionRate = await getCommissionRate(supabaseAdmin, vendorSubscriptionPlan, paymentMethodForCommission);
        // Commission is calculated on total_amount (matching database trigger behavior)
        // The trigger will recalculate this, but we set it here for consistency
        const commissionAmount = (totalAmount * commissionRate) / 100;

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

        // Create order - let database trigger generate order number for guaranteed uniqueness
        // The database trigger will auto-generate order_number if it's null/empty
        // Retry logic in case of race condition in database function
        let order = null;
        let orderError = null;
        const maxRetries = 5;

        for (let retry = 0; retry < maxRetries; retry++) {
            const { data: orderData, error: orderErr } = await supabase
                .from("orders")
                .insert({
                    order_number: null, // Let database trigger generate unique order number
                    customer_id: authUser.id,
                    vendor_id: vendorId,
                    status: paymentGateway === PaymentGateway.CASH_ON_DELIVERY ? OrderStatus.PLACED : OrderStatus.PENDING,
                    total_amount: totalAmount,
                    subtotal: subtotalExclusive,
                    tax_amount: totalTaxAmount + shippingTax, // Include shipping tax if applicable
                    shipping_amount: shippingAmount,
                    discount_amount: discountAmount,
                    commission_amount: commissionAmount,
                    shipping_address_id: shipping_address_id,
                    shipping_address: shippingAddressSnapshot,
                    customer_notes: customer_notes || null,
                    // Store dynamic settings used at order time
                    plan_at_order_time: vendorSubscriptionPlan,
                    payment_method_at_order_time: paymentMethodForCommission,
                    commission_rate: commissionRate,
                })
                .select()
                .single();

            order = orderData;
            orderError = orderErr;

            // Check if error is due to duplicate order number (race condition in database)
            if (
                orderError &&
                (orderError.code === "23505" ||
                    orderError.message?.includes("duplicate key") ||
                    orderError.message?.includes("unique constraint") ||
                    (orderError.message?.includes("order_number") && orderError.message?.includes("violates")))
            ) {
                // Database trigger had a race condition, retry after a small delay
                if (retry < maxRetries - 1) {
                    console.warn(`Duplicate order number detected (retry ${retry + 1}/${maxRetries}), retrying...`);
                    // Wait a bit longer each retry to avoid race condition
                    await new Promise((resolve) => setTimeout(resolve, 50 * (retry + 1)));
                    continue; // Retry
                }
            }

            // If no error or error is not duplicate, break
            if (!orderError) {
                break;
            }

            // If error is not duplicate, break and return error
            if (!orderError.message?.includes("duplicate") && !orderError.message?.includes("unique constraint")) {
                break;
            }
        }

        if (orderError || !order) {
            console.error("Order creation error:", orderError);
            return NextResponse.json(
                { error: `Failed to create order: ${orderError?.message || "Unknown error"}` },
                { status: 500 },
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

        // For COD orders, increment order_count for each product immediately
        // For Razorpay orders, this will be done after successful payment verification
        if (paymentGateway === PaymentGateway.CASH_ON_DELIVERY) {
            // Increment order_count for each unique product in the order
            const productIds = [...new Set(orderItemsData.map((item) => item.product_id))];
            for (const productId of productIds) {
                const { data: product } = await supabaseAdmin
                    .from("products")
                    .select("order_count")
                    .eq("id", productId)
                    .single();

                if (product) {
                    await supabaseAdmin
                        .from("products")
                        .update({ order_count: (product.order_count || 0) + 1 })
                        .eq("id", productId);
                }
            }

            // Send confirmation email for COD
            // We do this in background to not block response
            try {
                const emailPromise = sendOrderEmail(
                    authUser.email || "",
                    order.order_number || order.id,
                    totalAmount,
                    orderItemsData,
                    {
                        full_name: address.full_name,
                        address_line1: address.address_line1,
                        address_line2: address.address_line2,
                        city: address.city,
                        state: address.state,
                        pincode: address.pincode,
                        phone: address.phone,
                    },
                    "placed",
                    shippingAmount,
                );
                // We don't await this to keep response fast, or we can await if we want to ensure it sent.
                // Vercel serverless functions might kill background tasks if we don't await.
                // Safest to await or use waitUntil (if available in Next 15/latest).
                // Next.js App Router API routes: await is safe.
                await emailPromise;
            } catch (err) {
                console.error("Failed to send COD confirmation email:", err);
            }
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
            (page - 1) * limit,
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
            }),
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
