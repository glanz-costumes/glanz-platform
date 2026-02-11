/**
 * Orders API
 * GET /api/orders - List vendor's orders with filters and pagination
 * POST /api/orders - Create a new order
 */

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getVendorId } from "@/lib/api/auth";
import { createAdminClient } from "@glanz/supabase-client";
import { sendOrderConfirmationEmail, type OrderEmailData } from "@glanz/email";

/**
 * Valid order status values
 */
const VALID_ORDER_STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "returned",
    "refunded",
];

/**
 * List vendor's orders with filters
 */
export async function GET(request: NextRequest) {
    try {
        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);
        
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Parse query params
        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status") || undefined;
        const search = searchParams.get("search") || undefined;
        const dateFrom = searchParams.get("date_from") || undefined;
        const dateTo = searchParams.get("date_to") || undefined;
        const page = parseInt(searchParams.get("page") || "1");
        const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
        
        // Normalize empty strings to undefined
        const normalizedStatus = status && status !== "" && status !== "all" ? status : undefined;
        const normalizedSearch = search && search.trim() !== "" ? search.trim() : undefined;
        const normalizedDateFrom = dateFrom && dateFrom !== "" ? dateFrom : undefined;
        const normalizedDateTo = dateTo && dateTo !== "" ? dateTo : undefined;

        // Build query - optimized to fetch only essential fields
        let query = supabase
            .from("orders")
            .select(
                `
                id,
                order_number,
                status,
                total_amount,
                subtotal,
                tax_amount,
                shipping_amount,
                discount_amount,
                commission_amount,
                estimated_delivery_date,
                shipped_at,
                delivered_at,
                tracking_number,
                tracking_url,
                courier_partner_name,
                awb_id,
                customer_notes,
                vendor_notes,
                created_at,
                updated_at,
                order_items (
                    id,
                    product_id,
                    variant_id,
                    product_name,
                    variant_name,
                    product_image_url,
                    unit_price,
                    quantity,
                    total_price,
                    is_returned,
                    returned_at,
                    return_reason
                ),
                payments (
                    id,
                    amount,
                    status,
                    gateway,
                    transaction_id,
                    paid_at
                ),
                customer:users!orders_customer_id_fkey (
                    id,
                    full_name,
                    email,
                    phone
                ),
                shipping_address:addresses!orders_shipping_address_id_fkey (
                    id,
                    full_name,
                    phone,
                    address_line1,
                    address_line2,
                    landmark,
                    city,
                    state,
                    pincode,
                    country
                )
            `,
                { count: "exact" }
            )
            .eq("vendor_id", vendorId)
            .order("created_at", { ascending: false });

        // Apply filters in correct order for optimal query performance
        
        // 1. Apply status filter first (most selective)
        if (normalizedStatus && VALID_ORDER_STATUSES.includes(normalizedStatus)) {
            query = query.eq("status", normalizedStatus);
            console.log("[Orders API] Status filter applied:", {
                input: status,
                normalized: normalizedStatus,
                isValid: VALID_ORDER_STATUSES.includes(normalizedStatus)
            });
        } else if (status) {
            console.log("[Orders API] Status filter skipped:", {
                input: status,
                normalized: normalizedStatus,
                reason: !normalizedStatus ? "empty or 'all'" : "not in valid statuses"
            });
        }

        // 2. Apply date range filters (also selective)
        if (normalizedDateFrom) {
            // Parse date string (YYYY-MM-DD) - treat as UTC date to avoid timezone issues
            // Database stores timestamps in UTC, so we compare UTC dates
            const fromDate = new Date(normalizedDateFrom + "T00:00:00.000Z");
            query = query.gte("created_at", fromDate.toISOString());
            console.log("[Orders API] Date from filter:", {
                input: normalizedDateFrom,
                parsed: fromDate.toISOString()
            });
        }
        if (normalizedDateTo) {
            // Parse date string (YYYY-MM-DD) - treat as UTC date to avoid timezone issues
            // Database stores timestamps in UTC, so we compare UTC dates
            // Use end of day (23:59:59.999) to include the entire day
            const endDate = new Date(normalizedDateTo + "T23:59:59.999Z");
            query = query.lte("created_at", endDate.toISOString());
            console.log("[Orders API] Date to filter:", {
                input: normalizedDateTo,
                parsed: endDate.toISOString()
            });
        }

        // 3. Apply search filter
        const searchTerm = normalizedSearch;
        
        // Determine if search looks like an order number (contains digits or special chars)
        // This helps optimize: order number searches can use DB-level filtering and pagination
        const looksLikeOrderNumber = searchTerm ? /[0-9\-_]/.test(searchTerm) : false;
        
        if (searchTerm) {
            if (looksLikeOrderNumber) {
                // Order number search - filter at database level (efficient)
                query = query.ilike("order_number", `%${searchTerm}%`);
            }
            // For customer searches, don't filter at DB level - we'll filter by customer fields after fetch
        }

        // 4. Apply pagination
        // For order number searches, paginate at DB level (efficient)
        // For customer searches, fetch more records to filter by customer fields
        if (searchTerm && !looksLikeOrderNumber) {
            // Customer search - fetch more records to filter by customer name/email/phone
            query = query.limit(1000); // Fetch more for customer filtering
        } else {
            // Order number search or no search - paginate at database level
            const from = (page - 1) * limit;
            query = query.range(from, from + limit - 1);
        }

        const { data: orders, count, error } = await query;

        if (error) {
            console.error("Orders fetch error:", error);
            return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
        }

        // Debug logging
        console.log("[Orders API] Request filters:", { 
            status: normalizedStatus, 
            search: searchTerm, 
            dateFrom: normalizedDateFrom, 
            dateTo: normalizedDateTo, 
            page, 
            limit,
            looksLikeOrderNumber 
        });
        console.log("[Orders API] Query results:", { 
            ordersCount: orders?.length || 0, 
            dbCount: count,
            searchType: searchTerm ? (looksLikeOrderNumber ? "order_number" : "customer") : "none"
        });

        // Apply filters that require post-fetch processing (customer search)
        let filteredOrders = orders || [];
        
        // Apply customer name/email/phone search filter for customer searches
        if (searchTerm && !looksLikeOrderNumber) {
            // Customer search - filter by customer fields (name, email, phone) and order number
            const searchLower = searchTerm.toLowerCase();
            filteredOrders = filteredOrders.filter((order: any) => {
                // Check order number (in case user searches for order number that doesn't match pattern)
                if (order.order_number?.toLowerCase().includes(searchLower)) {
                    return true;
                }
                // Check customer fields (name, email, phone)
                const customer = order.customer;
                if (customer) {
                    const matchesName = customer.full_name?.toLowerCase().includes(searchLower);
                    const matchesEmail = customer.email?.toLowerCase().includes(searchLower);
                    const matchesPhone = customer.phone?.toLowerCase().includes(searchLower);
                    return matchesName || matchesEmail || matchesPhone;
                }
                return false;
            });
            
            // Debug logging
            if (process.env.NODE_ENV === "development") {
                console.log("[Orders API] Customer search filter:", { 
                    searchTerm, 
                    beforeFilter: orders?.length || 0, 
                    afterFilter: filteredOrders.length
                });
            }
        }

        // Calculate items count for each order
        const ordersWithItemsCount = filteredOrders.map((order) => ({
            ...order,
            items_count: order.order_items?.length || 0,
        }));

        // Handle pagination and count
        let paginatedOrders = ordersWithItemsCount;
        let totalCount = count || 0;
        
        // If customer search, apply pagination to filtered results
        if (searchTerm && !looksLikeOrderNumber) {
            // Customer search - pagination must be applied to filtered results
            totalCount = ordersWithItemsCount.length;
            const from = (page - 1) * limit;
            const to = from + limit;
            paginatedOrders = ordersWithItemsCount.slice(from, to);
        } else {
            // For order number search or no search, use database count (already paginated)
            totalCount = count || 0;
        }

        const response = {
            orders: paginatedOrders || [],
            pagination: {
                page,
                limit,
                total: totalCount,
                totalPages: Math.ceil(totalCount / limit),
            },
        };

        // Final debug log
        console.log("[Orders API] Response:", {
            ordersReturned: paginatedOrders.length,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
            page,
            limit
        });

        return NextResponse.json(response);
    } catch (error) {
        console.error("Orders API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

/**
 * Create a new order
 */
export async function POST(request: NextRequest) {
    try {
        console.log("[POST /api/orders] Starting order creation...");
        
        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);
        
        if (!vendorId) {
            console.error("[POST /api/orders] Vendor not found for user:", user.id);
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        console.log("[POST /api/orders] Vendor ID:", vendorId);

        const body = await request.json();
        console.log("[POST /api/orders] Request body:", JSON.stringify({ ...body, items: body.items?.map((i: { product_id?: string; variant_id?: string; quantity?: number; unit_price?: number }) => ({ product_id: i.product_id, variant_id: i.variant_id, quantity: i.quantity, unit_price: i.unit_price })) }, null, 2));
        
        const {
            customerEmail,
            customerPhone,
            customerName,
            items, // Array of { product_id, variant_id, quantity, unit_price }
            shippingAddress, // { full_name, phone, address_line1, address_line2, landmark, city, state, pincode, country }
            shippingAmount = 0,
            discountAmount = 0,
            customerNotes,
            vendorNotes,
            paymentGateway = "razorpay", // Vendor panel: online (Razorpay) only; no COD
        } = body;
        // Tax is always 18% of subtotal, applied by backend (client taxAmount is ignored)

        // Vendor panel supports only Razorpay / online payment
        if (paymentGateway === "cash_on_delivery") {
            return NextResponse.json(
                { error: "Cash on Delivery is not available. Use Razorpay (online payment) only." },
                { status: 400 }
            );
        }

        // Validate required fields
        if (!customerEmail || !customerEmail.trim()) {
            return NextResponse.json({ error: "Customer email is required" }, { status: 400 });
        }

        if (!customerPhone || !customerPhone.trim()) {
            return NextResponse.json({ error: "Customer phone number is required" }, { status: 400 });
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: "At least one order item is required" }, { status: 400 });
        }

        if (!shippingAddress || !shippingAddress.address_line1 || !shippingAddress.city || !shippingAddress.state || !shippingAddress.pincode) {
            return NextResponse.json({ error: "Complete shipping address is required" }, { status: 400 });
        }

        // Phone number is mandatory in shipping address
        if (!shippingAddress.phone || !shippingAddress.phone.trim()) {
            return NextResponse.json({ error: "Phone number is required in shipping address" }, { status: 400 });
        }

        const adminClient = createAdminClient();

        // Find or create customer by email
        let customer = null;
        const { data: existingCustomer } = await adminClient
            .from("users")
            .select("id, email, phone, full_name")
            .eq("email", customerEmail.trim().toLowerCase())
            .maybeSingle();

        if (existingCustomer) {
            customer = existingCustomer;
            // Update phone if provided and different
            if (customerPhone && existingCustomer.phone !== customerPhone) {
                await adminClient
                    .from("users")
                    .update({ phone: customerPhone.trim(), full_name: customerName?.trim() || existingCustomer.full_name })
                    .eq("id", existingCustomer.id);
                customer.phone = customerPhone.trim();
                if (customerName) customer.full_name = customerName.trim();
            }
        } else {
            // Create new customer user
            const { data: newCustomer, error: customerError } = await adminClient
                .from("users")
                .insert({
                    email: customerEmail.trim().toLowerCase(),
                    phone: customerPhone.trim(),
                    full_name: customerName?.trim() || null,
                    role: "customer",
                })
                .select()
                .single();

            if (customerError) {
                console.error("Customer creation error:", customerError);
                return NextResponse.json({ error: "Failed to create customer" }, { status: 500 });
            }
            customer = newCustomer;
        }

        if (!customer || !customer.id) {
            return NextResponse.json({ error: "Failed to get or create customer" }, { status: 500 });
        }

        // Create shipping address
        const { data: address, error: addressError } = await adminClient
            .from("addresses")
            .insert({
                user_id: customer.id,
                full_name: shippingAddress.full_name || customerName || customer.full_name || "Customer",
                phone: shippingAddress.phone || customerPhone,
                address_line1: shippingAddress.address_line1,
                address_line2: shippingAddress.address_line2 || null,
                landmark: shippingAddress.landmark || null,
                city: shippingAddress.city,
                state: shippingAddress.state,
                pincode: shippingAddress.pincode,
                country: shippingAddress.country || "India",
                is_default: false,
            })
            .select()
            .single();

        if (addressError) {
            console.error("Address creation error:", addressError);
            return NextResponse.json({ error: "Failed to create shipping address" }, { status: 500 });
        }

        // Calculate order totals and validate stock
        let subtotal = 0;
        const orderItems = [];

        for (const item of items) {
            const { product_id, variant_id, quantity, unit_price } = item;
            
            if (!product_id || !quantity || quantity <= 0 || !unit_price || unit_price < 0) {
                return NextResponse.json({ error: "Invalid order item data" }, { status: 400 });
            }

            // Fetch product details for order item
            const { data: product } = await adminClient
                .from("products")
                .select("name, primary_image_url, total_stock")
                .eq("id", product_id)
                .eq("vendor_id", vendorId)
                .single();

            if (!product) {
                return NextResponse.json({ error: `Product ${product_id} not found` }, { status: 404 });
            }

            let variantName = null;
            let productImage = product.primary_image_url;
            let variantStock = null;

            if (variant_id) {
                const { data: variant } = await adminClient
                    .from("product_variants")
                    .select("name, image_url, stock_quantity")
                    .eq("id", variant_id)
                    .eq("product_id", product_id)
                    .single();

                if (variant) {
                    variantName = variant.name;
                    if (variant.image_url) productImage = variant.image_url;
                    variantStock = variant.stock_quantity;
                    
                    // Check variant stock - warn but allow for vendor-created orders
                    if (variantStock !== null && variantStock < quantity) {
                        console.warn(`[POST /api/orders] Warning: Variant ${variant_id} has only ${variantStock} stock, but order requires ${quantity}. Stock will be set to 0.`);
                        // For vendor-created orders, we allow this - the trigger will handle it by setting stock to 0
                    }
                }
            } else {
                // Check product total stock if no variant
                if (product.total_stock !== null && product.total_stock < quantity) {
                    console.warn(`[POST /api/orders] Warning: Product ${product_id} has only ${product.total_stock} stock, but order requires ${quantity}. Stock will be set to 0.`);
                    // For vendor-created orders, we allow this - the trigger will handle it by setting stock to 0
                }
            }

            const itemTotal = unit_price * quantity;
            subtotal += itemTotal;

            orderItems.push({
                product_id,
                variant_id: variant_id || null,
                product_name: product.name,
                variant_name: variantName,
                product_image_url: productImage,
                unit_price: unit_price,
                quantity: quantity,
                total_price: itemTotal,
            });
        }

        // Apply 18% tax on subtotal (backend-only; vendor cannot override)
        const taxAmount = Math.round(subtotal * 0.18 * 100) / 100;
        const totalAmount = subtotal + (shippingAmount || 0) + taxAmount - (discountAmount || 0);

        // Generate order number (format: ORD-YYYYMMDD-XXXXX)
        const date = new Date();
        const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
        const randomSuffix = Math.floor(Math.random() * 100000).toString().padStart(5, "0");
        const orderNumber = `ORD-${dateStr}-${randomSuffix}`;

        // Create order
        const { data: order, error: orderError } = await adminClient
            .from("orders")
            .insert({
                order_number: orderNumber,
                customer_id: customer.id,
                vendor_id: vendorId,
                shipping_address_id: address.id,
                status: "pending",
                subtotal: subtotal,
                tax_amount: taxAmount,
                shipping_amount: shippingAmount || 0,
                discount_amount: discountAmount || 0,
                total_amount: totalAmount,
                commission_amount: 0, // Will be calculated later
                customer_notes: customerNotes || null,
                vendor_notes: vendorNotes || null,
            })
            .select()
            .single();

        if (orderError) {
            console.error("Order creation error:", orderError);
            return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
        }

        // Create order items - ensure data types are correct
        const itemsToInsert = orderItems.map((item) => ({
            order_id: order.id,
            product_id: item.product_id,
            variant_id: item.variant_id || null, // Ensure null instead of empty string
            product_name: item.product_name,
            variant_name: item.variant_name || null,
            product_image_url: item.product_image_url || null,
            unit_price: parseFloat(item.unit_price.toString()), // Ensure it's a number
            quantity: parseInt(item.quantity.toString(), 10), // Ensure it's an integer
            total_price: parseFloat(item.total_price.toString()), // Ensure it's a number
        }));

        console.log("[POST /api/orders] Inserting order items:", JSON.stringify(itemsToInsert, null, 2));

        const { data: insertedItems, error: itemsError } = await adminClient
            .from("order_items")
            .insert(itemsToInsert)
            .select();

        if (itemsError) {
            console.error("[POST /api/orders] Order items creation error:", itemsError);
            console.error("[POST /api/orders] Error details:", {
                message: itemsError.message,
                code: itemsError.code,
                details: itemsError.details,
                hint: itemsError.hint,
            });
            // Try to delete the order if items creation fails
            try {
                await adminClient.from("orders").delete().eq("id", order.id);
            } catch (deleteError) {
                console.error("[POST /api/orders] Failed to delete order after items error:", deleteError);
            }
            return NextResponse.json(
                {
                    error: "Failed to create order items",
                    details: itemsError.message,
                    code: itemsError.code,
                    hint: itemsError.hint,
                },
                { status: 500 }
            );
        }

        console.log("[POST /api/orders] Successfully created", insertedItems?.length || 0, "order items");

        // Create payment record
        // For COD orders, don't create payment record yet - it will be created when order is delivered
        // For online payments, create payment record with pending status
        if (paymentGateway !== "cash_on_delivery") {
            const { error: paymentError } = await adminClient
                .from("payments")
                .insert({
                    order_id: order.id,
                    amount: totalAmount,
                    status: "pending",
                    gateway: paymentGateway,
                    transaction_id: null,
                });

            if (paymentError) {
                console.error("Payment creation error:", paymentError);
                // Non-critical - order still created
            }
        } else {
            // COD orders: Payment record will be created when order is marked as delivered
            console.log(`[COD Order Created] Order ${order.order_number}: Payment record will be created when order is delivered.`);
        }

        // Fetch complete order with relations
        const { data: completeOrder, error: fetchError } = await adminClient
            .from("orders")
            .select(
                `
                *,
                order_items (*),
                payments (*),
                customer:users!orders_customer_id_fkey (*),
                shipping_address:addresses!orders_shipping_address_id_fkey (*)
            `
            )
            .eq("id", order.id)
            .single();

        if (fetchError) {
            console.error("Order fetch error:", fetchError);
            return NextResponse.json({ order, success: true }, { status: 201 });
        }

        // Send order confirmation email to customer
        try {
            const emailData: OrderEmailData = {
                orderNumber: completeOrder.order_number,
                customerName: completeOrder.customer?.full_name || "Customer",
                customerEmail: customer.email,
                orderDate: new Date(completeOrder.created_at).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                }),
                totalAmount: completeOrder.total_amount,
                items: completeOrder.order_items?.map((item: { product_name?: string; variant_name?: string; quantity?: number; unit_price?: unknown; total_price?: unknown }) => ({
                    productName: item.product_name,
                    variantName: item.variant_name || undefined,
                    quantity: item.quantity,
                    unitPrice: parseFloat(String(item.unit_price ?? 0)),
                    totalPrice: parseFloat(String(item.total_price ?? 0)),
                })) || [],
                shippingAddress: {
                    fullName: address.full_name,
                    phone: address.phone,
                    addressLine1: address.address_line1,
                    addressLine2: address.address_line2 || undefined,
                    landmark: address.landmark || undefined,
                    city: address.city,
                    state: address.state,
                    pincode: address.pincode,
                    country: address.country,
                },
                paymentMethod: paymentGateway === "cash_on_delivery" ? "Cash on Delivery" : paymentGateway,
            };

            const emailResult = await sendOrderConfirmationEmail(emailData);
            if (emailResult.success) {
                console.log("[POST /api/orders] Order confirmation email sent successfully");
            } else {
                console.error("[POST /api/orders] Failed to send order confirmation email:", emailResult.error);
                // Don't fail the order creation if email fails
            }
        } catch (emailError) {
            console.error("[POST /api/orders] Error sending order confirmation email:", emailError);
            // Don't fail the order creation if email fails
        }

        return NextResponse.json({ order: completeOrder, success: true }, { status: 201 });
    } catch (error) {
        console.error("Order creation error:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Internal server error" },
            { status: 500 }
        );
    }
}
