/**
 * Order Invoice Proxy API
 * Proxies request to Supabase Edge Function to generate the Invoice PDF
 */

import { createServerClient, getOrderById } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { searchParams } = new URL(request.url);
        const token = searchParams.get("token") || request.headers.get("authorization")?.split(" ")[1];

        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, token);

        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id: orderId } = await params;

        // 1. Fetch order to verify ownership
        const { data: orderResponse, error } = await getOrderById(supabase, orderId);
        const order = orderResponse as any;

        if (error || !order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        if (order.customer_id !== authUser.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        // 2. Call Supabase Edge Function
        const edgeFunctionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-invoice`;

        const response = await fetch(edgeFunctionUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                // Passing service role or anon key depends on function config. 
                // Usually anon key is fine if the function handles its own auth or if we trust our proxy.
                "Authorization": `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({ order_id: orderId }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            return NextResponse.json({ error: errorData.error || "Failed to generate invoice" }, { status: response.status });
        }

        // 3. Return the PDF response
        const pdfBlob = await response.blob();

        return new NextResponse(pdfBlob, {
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `inline; filename="Invoice-${order.invoice_number || order.order_number || orderId}.pdf"`,
            },
        });
    } catch (error: any) {
        console.error("Invoice GET error:", error);
        return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
    }
}
