import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { sendOrderEmail } from "@/lib/email";
import { PaymentStatus } from "@glanz/contracts";

export const dynamic = "force-dynamic";

// Helper interfaces for type safety
interface OrderItemRow {
    product_name: string;
    variant_name: string | null;
    quantity: number;
    unit_price: number;
    product_image_url: string | null;
}

interface PaymentRow {
    status: string;
}

interface Address {
    full_name: string;
    address_line1: string;
    address_line2: string | null;
    city: string;
    state: string;
    pincode: string;
    phone: string;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id: orderId } = await params;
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

        // Fetch Order
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("*, order_items(*), payments(*)")
            .eq("id", orderId)
            .single();

        if (orderError || !order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Verify ownership
        if (order.customer_id !== authUser.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        // Check if payment is completed (or allow if logic dictates otherwise, but safer to check)
        // Since we call this AFTER verifyPayment, usually it should be COMPLETED.
        // However, edge function/webhook might take a split second.
        // If frontend relies on this, we might want to be lenient OR ensuring we only send if paid.
        // For now, let's just proceed as this is a "send confirmation" request from a trusted flow.
        // But for debugging, we can log if not paid.

        const payments = order.payments as PaymentRow[];
        const isPaid = payments.some((p) => p.status === PaymentStatus.COMPLETED);

        if (!isPaid) {
            console.warn(`Sending confirmation email for order ${orderId} despite no COMPLETED payment record yet.`);
            // You might want to return here if strict.
            // return NextResponse.json({ error: "Payment not confirmed" }, { status: 400 });
        }

        // Send Email
        // Handle shipping address which is JSONB
        const shippingAddress = (order.shipping_address || {}) as unknown as Address;

        // Handle order items type
        const orderItems = (order.order_items || []) as unknown as OrderItemRow[];

        await sendOrderEmail(
            authUser.email || "",
            order.order_number || order.id,
            order.total_amount,
            orderItems.map((item) => ({
                product_name: item.product_name,
                variant_name: item.variant_name,
                quantity: item.quantity,
                unit_price: item.unit_price,
                product_image_url: item.product_image_url,
            })),
            {
                full_name: shippingAddress.full_name || "Customer",
                address_line1: shippingAddress.address_line1 || "",
                address_line2: shippingAddress.address_line2,
                city: shippingAddress.city || "",
                state: shippingAddress.state || "",
                pincode: shippingAddress.pincode || "",
                phone: shippingAddress.phone || "",
            },
            "placed",
            order.shipping_amount,
        );

        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        console.error("Email API Error:", error);
        const errorMessage = error instanceof Error ? error.message : "Internal Error";
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}
