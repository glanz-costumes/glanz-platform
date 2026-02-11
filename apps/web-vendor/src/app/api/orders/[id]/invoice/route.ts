/**
 * Invoice PDF Generation API for Vendor
 * GET /api/orders/[id]/invoice - Generate and download invoice PDF
 */

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getVendorId } from "@/lib/api/auth";
import { createAdminClient } from "@glanz/supabase-client";
import { jsPDF } from "jspdf";

// Format currency for PDF (with "Rs" prefix, matching admin pattern)
function formatCurrencyPDF(amount: number): string {
    return "Rs " + new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);

        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Fetch order with related data
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select(`
                *,
                vendor:vendors!orders_vendor_id_fkey(
                    id,
                    store_name,
                    business_name,
                    email,
                    phone,
                    address_line1,
                    address_line2,
                    city,
                    state,
                    pincode,
                    gst_number
                ),
                customer:users!orders_customer_id_fkey(
                    id,
                    full_name,
                    email,
                    phone
                ),
                shipping_address:addresses!orders_shipping_address_id_fkey(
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
            `)
            .eq("id", id)
            .eq("vendor_id", vendorId) // Ensure vendor can only access their own orders
            .single();

        if (orderError || !order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Verify order belongs to this vendor
        if (order.vendor_id !== vendorId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        // Fetch order items
        const { data: orderItems, error: itemsError } = await supabase
            .from("order_items")
            .select("*")
            .eq("order_id", id)
            .order("created_at", { ascending: true });

        if (itemsError) {
            return NextResponse.json(
                { error: "Failed to fetch order items" },
                { status: 500 }
            );
        }

        if (!orderItems || orderItems.length === 0) {
            return NextResponse.json(
                { error: "Order has no items" },
                { status: 400 }
            );
        }

        // Create PDF document using jsPDF
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
        const pageWidth = 210; // A4 width in mm
        const pageHeight = 297; // A4 height in mm
        const margin = 20;
        const contentWidth = pageWidth - 2 * margin;
        let yPosition = margin;

        // Header
        doc.setFontSize(24);
        doc.setFont("helvetica", "bold");
        doc.text("INVOICE", pageWidth / 2, yPosition, { align: "center" });
        yPosition += 15;

        // Vendor Info (Left)
        const vendor = order.vendor as any;
        const customer = order.customer as any;

        if (!vendor) {
            throw new Error("Vendor information not found");
        }
        if (!customer) {
            throw new Error("Customer information not found");
        }

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("From:", margin, yPosition);
        yPosition += 5;
        doc.setFont("helvetica", "bold");
        doc.text(vendor.store_name || vendor.business_name || "Vendor", margin, yPosition);
        yPosition += 5;
        doc.setFont("helvetica", "normal");
        if (vendor.address_line1) {
            doc.text(vendor.address_line1, margin, yPosition);
            yPosition += 5;
        }
        if (vendor.address_line2) {
            doc.text(vendor.address_line2, margin, yPosition);
            yPosition += 5;
        }
        if (vendor.city && vendor.state) {
            doc.text(`${vendor.city}, ${vendor.state} ${vendor.pincode || ""}`.trim(), margin, yPosition);
            yPosition += 5;
        }
        if (vendor.email) {
            doc.text(`Email: ${vendor.email}`, margin, yPosition);
            yPosition += 5;
        }
        if (vendor.phone) {
            doc.text(`Phone: ${vendor.phone}`, margin, yPosition);
            yPosition += 5;
        }
        if (vendor.gst_number) {
            doc.text(`GSTIN: ${vendor.gst_number}`, margin, yPosition);
            yPosition += 5;
        }

        // Customer Info (Right)
        const customerStartY = margin + 10;
        const customerX = pageWidth - margin - 80;
        let customerY = customerStartY;

        doc.setFont("helvetica", "normal");
        doc.text("Bill To:", customerX, customerY);
        customerY += 5;
        doc.setFont("helvetica", "bold");
        doc.text(customer.full_name || "Customer", customerX, customerY);
        customerY += 5;
        doc.setFont("helvetica", "normal");
        if (order.shipping_address) {
            const address = order.shipping_address as any;
            if (address.address_line1) {
                doc.text(address.address_line1, customerX, customerY);
                customerY += 5;
            }
            if (address.address_line2) {
                doc.text(address.address_line2, customerX, customerY);
                customerY += 5;
            }
            if (address.city) {
                const cityLine = `${address.city}${address.state ? `, ${address.state}` : ""} ${address.pincode || ""}`.trim();
                doc.text(cityLine, customerX, customerY);
                customerY += 5;
            }
        }
        if (customer.email) {
            doc.text(`Email: ${customer.email}`, customerX, customerY);
            customerY += 5;
        }
        if (customer.phone) {
            doc.text(`Phone: ${customer.phone}`, customerX, customerY);
            customerY += 5;
        }

        // Invoice Details (Right)
        yPosition = Math.max(yPosition, customerY) + 10;
        const invoiceDetailsY = yPosition;
        doc.setFont("helvetica", "normal");
        doc.text(`Invoice #: ${order.order_number}`, pageWidth - margin, invoiceDetailsY, { align: "right" });
        doc.text(`Date: ${formatDate(order.created_at)}`, pageWidth - margin, invoiceDetailsY + 5, { align: "right" });
        if (order.shipped_at) {
            doc.text(`Shipped: ${formatDate(order.shipped_at)}`, pageWidth - margin, invoiceDetailsY + 10, { align: "right" });
            yPosition = invoiceDetailsY + 15;
        } else {
            yPosition = invoiceDetailsY + 10;
        }

        // Line
        yPosition += 5;
        doc.setLineWidth(0.5);
        doc.line(margin, yPosition, pageWidth - margin, yPosition);
        yPosition += 10;

        // Items Table Header
        const tableTop = yPosition;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("Item", margin, tableTop);
        doc.text("Qty", margin + 110, tableTop, { align: "right" });
        doc.text("Unit Price", margin + 140, tableTop, { align: "right" });
        doc.text("Total", margin + 170, tableTop, { align: "right" });

        doc.setLineWidth(0.3);
        doc.line(margin, tableTop + 3, pageWidth - margin, tableTop + 3);
        yPosition = tableTop + 10;

        // Items
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        let currentY = yPosition;

        orderItems.forEach((item: any) => {
            const itemName = item.variant_name
                ? `${item.product_name} (${item.variant_name})`
                : item.product_name;

            // Handle long item names by splitting
            const itemLines = doc.splitTextToSize(itemName, 90);
            const itemHeight = Math.max(itemLines.length * 5, 5);
            
            // Center the text vertically for multi-line items
            const textStartY = currentY + (itemHeight / 2) - ((itemLines.length - 1) * 2.5);
            itemLines.forEach((line: string, index: number) => {
                doc.text(line, margin, textStartY + (index * 5));
            });
            
            // Align quantity, price, and total to the right
            doc.text(item.quantity.toString(), margin + 110, currentY + (itemHeight / 2), { align: "right" });
            doc.text(formatCurrencyPDF(item.unit_price), margin + 140, currentY + (itemHeight / 2), { align: "right" });
            doc.text(formatCurrencyPDF(item.total_price), margin + 170, currentY + (itemHeight / 2), { align: "right" });

            currentY += itemHeight + 3;
        });

        // Line
        yPosition = currentY + 5;
        doc.setLineWidth(0.5);
        doc.line(margin, yPosition, pageWidth - margin, yPosition);
        yPosition += 10;

        // Totals (Right aligned)
        const totalsX = margin + 130;
        let totalsY = yPosition;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text("Subtotal:", totalsX, totalsY, { align: "right" });
        doc.text(formatCurrencyPDF(order.subtotal || 0), margin + 170, totalsY, { align: "right" });
        totalsY += 7;

        // Show tax breakdown (GST)
        if (order.tax_amount && order.tax_amount > 0) {
            const taxBase = order.subtotal || 0;
            const effectiveTaxBase = taxBase + (order.tax_amount || 0);
            const gstRate = effectiveTaxBase > 0 ? ((order.tax_amount / effectiveTaxBase) * 100).toFixed(2) : "0.00";

            doc.text(`GST (${gstRate}%):`, totalsX, totalsY, { align: "right" });
            doc.text(formatCurrencyPDF(order.tax_amount), margin + 170, totalsY, { align: "right" });
            totalsY += 7;
        }

        if (order.shipping_amount && order.shipping_amount > 0) {
            doc.text("Shipping:", totalsX, totalsY, { align: "right" });
            doc.text(formatCurrencyPDF(order.shipping_amount), margin + 170, totalsY, { align: "right" });
            totalsY += 7;
        }

        if (order.discount_amount && order.discount_amount > 0) {
            doc.text("Discount:", totalsX, totalsY, { align: "right" });
            doc.text("-" + formatCurrencyPDF(order.discount_amount), margin + 170, totalsY, { align: "right" });
            totalsY += 7;
        }

        totalsY += 3;
        doc.setLineWidth(0.3);
        doc.line(margin, totalsY, pageWidth - margin, totalsY);
        totalsY += 7;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("Total:", totalsX, totalsY, { align: "right" });
        doc.text(formatCurrencyPDF(order.total_amount), margin + 170, totalsY, { align: "right" });

        // Payment Info
        totalsY += 15;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text("Payment Method:", margin, totalsY);
        doc.setFont("helvetica", "bold");
        const paymentMethod = order.payment_method_at_order_time;
        const paymentMethodDisplay = paymentMethod === "razorpay" || paymentMethod === "online"
            ? "Razorpay"
            : paymentMethod === "stripe"
            ? "Online"
            : paymentMethod === "cod" || paymentMethod === "cash_on_delivery"
            ? "Cash on Delivery"
            : paymentMethod?.toUpperCase() || "N/A";
        doc.text(paymentMethodDisplay, margin + 40, totalsY);

        // Footer
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.text(
            "This is a computer-generated invoice and does not require a signature.",
            pageWidth / 2,
            pageHeight - 20,
            { align: "center" }
        );

        // Generate PDF buffer
        const pdfBuffer = Buffer.from(doc.output("arraybuffer"));

        // Return PDF as response
        return new NextResponse(pdfBuffer, {
            status: 200,
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="invoice-${order.order_number}.pdf"`,
                "Content-Length": pdfBuffer.length.toString(),
            },
        });
    } catch (error: any) {
        console.error("Invoice generation error:", error);
        console.error("Error stack:", error.stack);
        return NextResponse.json(
            { 
                error: "Failed to generate invoice", 
                details: error.message,
                stack: process.env.NODE_ENV === "development" ? error.stack : undefined
            },
            { status: 500 }
        );
    }
}
