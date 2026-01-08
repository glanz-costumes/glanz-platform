import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

// Initialize Admin Client (Service Role)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const adminAuthClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
    },
});

export async function POST(req: NextRequest) {
    try {
        // 1. Authenticate User (verify token)
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.replace("Bearer ", "");
        const {
            data: { user },
            error: authError,
        } = await adminAuthClient.auth.getUser(token);

        if (authError || !user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // 2. Parse Body
        const body = await req.json();
        const { items, addressId, paymentMethod } = body;

        if (!items || !items.length || !addressId || !paymentMethod) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        // 3. Fetch Vendor ID (from first product)
        const { data: productData, error: productError } = await adminAuthClient
            .from("products")
            .select("vendor_id")
            .eq("id", items[0].productId)
            .single();

        if (productError || !productData) {
            console.error("Vendor fetch error:", productError);
            return NextResponse.json({ error: "Failed to fetch vendor info" }, { status: 500 });
        }

        // 4. Calculate Totals
        // Note: Ideally re-verify prices from DB, but using payload for now as per previous logic
        const subtotal = items.reduce(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (acc: number, item: any) => acc + item.price * item.quantity,
            0
        );
        const shipping = subtotal > 1000 ? 0 : 99;
        const total = subtotal + shipping;

        // Calculate Discount (Visual only if not re-verifying)
        const totalDiscount = items.reduce(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (acc: number, item: any) => {
                const original = item.originalPrice || item.price;
                return acc + (original - item.price) * item.quantity;
            },
            0
        );

        // 5. Create Order
        const orderData = {
            customer_id: user.id,
            shipping_address_id: addressId,
            vendor_id: productData.vendor_id,
            total_amount: total,
            status: "pending",
            shipping_amount: shipping,
            subtotal: subtotal,
            tax_amount: 0,
            discount_amount: totalDiscount,
            commission_amount: 0,
            order_number: `ORD-${Date.now()}`,
        };

        const { data: order, error: orderError } = await adminAuthClient.from("orders").insert(orderData).select().single();

        if (orderError) {
            console.error("Order create error:", orderError);
            return NextResponse.json({ error: orderError.message }, { status: 500 });
        }

        // 6. Create Payment
        const paymentData = {
            order_id: order.id,
            amount: total,
            status: "pending",
            gateway: paymentMethod === "cod" ? "cash_on_delivery" : "razorpay",
            refund_amount: 0,
        };

        const { error: paymentError } = await adminAuthClient.from("payments").insert(paymentData);

        if (paymentError) {
            console.error("Payment create error:", paymentError);
            // In a real app, might want to rollback order here, but keeping simple for now
            return NextResponse.json({ error: "Failed to create payment record" }, { status: 500 });
        }

        // 7. Create Order Items
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const orderItems = items.map((item: any) => ({
            order_id: order.id,
            product_id: item.productId,
            variant_id: item.variantId,
            quantity: item.quantity,
            unit_price: item.price,
            total_price: item.price * item.quantity,
            product_name: item.name,
            variant_name: item.variant,
            product_image_url: item.image,
            is_returned: false,
        }));

        const { error: itemsError } = await adminAuthClient.from("order_items").insert(orderItems);

        if (itemsError) {
            console.error("Order items error:", itemsError);
            return NextResponse.json({ error: "Failed to create order items" }, { status: 500 });
        }

        return NextResponse.json({ success: true, orderId: order.id });
    } catch (error) {
        console.error("API Error:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Internal Server Error" },
            { status: 500 }
        );
    }
}
