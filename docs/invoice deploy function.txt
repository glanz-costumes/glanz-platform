// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import { jsPDF } from "npm:jspdf";
import { LOGO_BASE64 } from "./logo.ts";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Convert number to words (Indian format)
function numberToWords(num: number): string {
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
    const teens = [
        "Ten",
        "Eleven",
        "Twelve",
        "Thirteen",
        "Fourteen",
        "Fifteen",
        "Sixteen",
        "Seventeen",
        "Eighteen",
        "Nineteen",
    ];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    if (num === 0) return "Zero Rupees Only";

    const convert = (n: number): string => {
        if (n === 0) return "";
        if (n < 10) return ones[n];
        if (n < 20) return teens[n - 10];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
        if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + convert(n % 100) : "");
        if (n < 100000) return convert(Math.floor(n / 1000)) + " Thousand" + (n % 1000 ? " " + convert(n % 1000) : "");
        if (n < 10000000) return convert(Math.floor(n / 100000)) + " Lakh" + (n % 100000 ? " " + convert(n % 100000) : "");
        return convert(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 ? " " + convert(n % 10000000) : "");
    };

    const rupees = Math.floor(num);
    const paisa = Math.round((num - rupees) * 100);

    let result = (convert(rupees) || "Zero") + " Rupees";

    if (paisa > 0) {
        result += " and " + convert(paisa) + " Paisa";
    }

    return result + " Only";
}

function formatCurrency(amount: number): string {
    return amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function generateInvoiceNumber(): string {
    const num = Math.floor(100000 + Math.random() * 900000);
    return `INV-${num}`;
}

serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

        const { order_id } = await req.json();

        if (!order_id) {
            return new Response(JSON.stringify({ error: "order_id is required" }), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
                status: 400,
            });
        }

        // Fetch order with vendor
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select(`
                *,
                vendor:vendors(*),
                customer:users(*),
                shipping_address:addresses(*)
            `)
            .eq("id", order_id)
            .single();

        if (orderError || !order) {
            return new Response(JSON.stringify({ error: "Order not found" }), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
                status: 404,
            });
        }

        // Check payment status or order status for billability
        // Try to get the latest completed payment, but fallback to any payment if order is shipped/delivered
        let { data: payment } = await supabase
            .from("payments")
            .select("*")
            .eq("order_id", order_id)
            .eq("status", "completed")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (!payment) {
            // If no completed payment, check if it's a COD or Delivered order
            const { data: anyPayment } = await supabase
                .from("payments")
                .select("*")
                .eq("order_id", order_id)
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle();
            
            payment = anyPayment;
        }

        // List of statuses that are allowed to generate an invoice even if payment isn't marked "completed"
        // (e.g. delivered COD orders, shipped orders)
        const billableStatuses = ["placed", "confirmed", "processing", "shipped", "delivered"];
        const isBillable = billableStatuses.includes(order.status);

        if (!payment && !isBillable) {
            return new Response(JSON.stringify({ error: "Payment not completed and order is not in a billable state" }), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
                status: 400,
            });
        }

        // Fetch order items
        const { data: orderItems, error: itemsError } = await supabase
            .from("order_items")
            .select("*")
            .eq("order_id", order_id);

        if (itemsError || !orderItems?.length) {
            return new Response(JSON.stringify({ error: "Order items not found" }), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
                status: 404,
            });
        }

        const { data: customer } = await supabase.from("users").select("*").eq("id", order.customer_id).maybeSingle();

        const vendor = order.vendor;
        const shippingAddress = order.shipping_address || {};

        // Generate invoice number
        let invoiceNumber = order.invoice_number;
        if (!invoiceNumber) {
            invoiceNumber = generateInvoiceNumber();
            await supabase.from("orders").update({ invoice_number: invoiceNumber }).eq("id", order_id);
        }
        const invoiceDate = (payment && payment.created_at) || order.created_at || new Date().toISOString();

        // Create PDF (A4 Portrait - like Flipkart) with compression
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 10;
        const contentWidth = pageWidth - 2 * margin;
        let y = margin;

        // Helper to draw bordered box
        const drawBox = (x: number, yPos: number, w: number, h: number) => {
            doc.setDrawColor(0, 0, 0);
            doc.setLineWidth(0.2);
            doc.rect(x, yPos, w, h);
        };

        // ========== HEADER ==========
        const headerHeight = 20;
        drawBox(margin, y, contentWidth, headerHeight);

        // Logo/Brand
        if (LOGO_BASE64) {
            try {
                const imgProps = doc.getImageProperties(LOGO_BASE64);
                const logoHeight = 14;
                const aspect = imgProps.width / imgProps.height;
                const logoWidth = aspect * logoHeight;
                doc.addImage(LOGO_BASE64, "PNG", margin + 3, y + 2, logoWidth, logoHeight, undefined, "FAST");
                
                doc.setFontSize(14); 
                doc.setFont("helvetica", "bold");
                doc.setTextColor(218, 61, 52); // Brand Red (#da3d34)
                // Force brand red specifically for GLANZ text
                doc.text("GLANZ", margin + 3 + logoWidth + 4, y + 2 + (logoHeight / 2), { baseline: "middle" }); 
            } catch (e) {
                // Fallback to text
                doc.setFontSize(16);
                doc.setFont("helvetica", "bold");
                doc.setTextColor(218, 61, 52); // Brand Red
                doc.text("GLANZ", margin + 3, y + 10);
            }
        } else {
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(218, 61, 52); // Brand Red
            doc.text("GLANZ ECOMMERCE", margin + 3, y + 10);
        }

        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0);
        doc.text("Tax Invoice", pageWidth / 2, y + 7, { align: "center" });

        // Invoice Info (right side)
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.text(`Invoice No: ${invoiceNumber}`, pageWidth - margin - 3, y + 5, { align: "right" });
        doc.text(`Date: ${formatDate(invoiceDate)}`, pageWidth - margin - 3, y + 10, { align: "right" });
        doc.text(`Order No: ${order.order_number}`, pageWidth - margin - 3, y + 15, { align: "right" });

        y += headerHeight;

        // ========== SELLER & BUYER INFO (2 columns) ==========
        const halfWidth = contentWidth / 2;
        const infoBoxHeight = 35;

        // Sold By Box (Left)
        drawBox(margin, y, halfWidth, infoBoxHeight);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("Sold By:", margin + 3, y + 5);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        let sellerY = y + 10;
        doc.text(vendor?.store_name || "Glanz Ecommerce", margin + 3, sellerY);
        sellerY += 4;
        if (vendor?.address_line1) {
            doc.text(vendor.address_line1, margin + 3, sellerY);
            sellerY += 4;
        }
        if (vendor?.city || vendor?.state) {
            doc.text(`${vendor?.city || ""}, ${vendor?.state || ""} - ${vendor?.pincode || ""}`, margin + 3, sellerY);
            sellerY += 4;
        }
        if (vendor?.gst_number) {
            doc.text(`GSTIN: ${vendor.gst_number}`, margin + 3, sellerY);
            sellerY += 4;
        }
        if (vendor?.pan_number) {
            doc.text(`PAN: ${vendor.pan_number}`, margin + 3, sellerY);
        }

        // Billing/Shipping Address Box (Right)
        drawBox(margin + halfWidth, y, halfWidth, infoBoxHeight);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("Shipping Address:", margin + halfWidth + 3, y + 5);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        let buyerY = y + 10;
        doc.text(shippingAddress.full_name || customer?.full_name || "Customer", margin + halfWidth + 3, buyerY);
        buyerY += 4;
        if (shippingAddress.address_line1) {
            doc.text(shippingAddress.address_line1, margin + halfWidth + 3, buyerY);
            buyerY += 4;
        }
        if (shippingAddress.city || shippingAddress.state) {
            doc.text(
                `${shippingAddress.city || ""}, ${shippingAddress.state || ""} - ${shippingAddress.pincode || ""}`,
                margin + halfWidth + 3,
                buyerY
            );
            buyerY += 4;
        }
        if (shippingAddress.phone) {
            doc.text(`Phone: ${shippingAddress.phone}`, margin + halfWidth + 3, buyerY);
        }

        y += infoBoxHeight;

        // ========== PRODUCT TABLE ==========
        const tableTop = y;
        const tableHeaderHeight = 8;
        const rowHeight = 7;

        // Table Headers
        const cols = [
            { header: "S.No", width: 10 },
            { header: "Description", width: 85 },
            { header: "Qty", width: 15 },
            { header: "Unit Price (Rs)", width: 25 },
            { header: "Tax (Rs)", width: 30 },
            { header: "Amount (Rs)", width: 25 },
        ];

        // Header Row
        doc.setFillColor(240, 240, 240);
        doc.rect(margin, y, contentWidth, tableHeaderHeight, "FD");

        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        let colX = margin;
        cols.forEach((col) => {
            doc.text(col.header, colX + 2, y + 5.5);
            colX += col.width;
        });
        y += tableHeaderHeight;

        // Get tax rate
        const { data: taxSettings } = await supabase
            .from("platform_settings")
            .select("setting_value")
            .eq("setting_key", "tax_configuration")
            .eq("is_active", true)
            .single();
        const taxRate = taxSettings?.setting_value?.default_gst_rate || 18;

        // Data Rows
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        let subtotal = 0;
        let totalTax = 0;

        orderItems.forEach((item: any, index: number) => {
            const itemTotal = item.total_price || item.unit_price * item.quantity;
            const taxAmount = itemTotal - itemTotal / (1 + taxRate / 100);
            const baseAmount = itemTotal - taxAmount;
            const unitPrice = baseAmount / item.quantity;

            subtotal += baseAmount;
            totalTax += taxAmount;

            colX = margin;

            // S.No
            doc.text((index + 1).toString(), colX + 2, y + 4.5);
            colX += cols[0].width;

            // Description
            let desc = item.product_name;
            if (item.variant_name) desc += ` (${item.variant_name})`;
            if (desc.length > 45) desc = desc.substring(0, 42) + "...";
            doc.text(desc, colX + 2, y + 4.5);
            colX += cols[1].width;

            // Qty
            doc.text(item.quantity.toString(), colX + 2, y + 4.5);
            colX += cols[2].width;

            // Unit Price
            doc.text(formatCurrency(unitPrice), colX + 2, y + 4.5);
            colX += cols[3].width;

            // Tax
            const taxText1 = formatCurrency(taxAmount);
            const taxText2 = ` (${taxRate}%)`;
            doc.text(taxText1, colX + 2, y + 4.5);
            const w1 = doc.getTextWidth(taxText1);
            doc.setFont("helvetica", "bold");
            doc.text(taxText2, colX + 2 + w1, y + 4.5);
            doc.setFont("helvetica", "normal");
            colX += cols[4].width;

            // Amount
            doc.text(formatCurrency(itemTotal), colX + 2, y + 4.5);

            // Row border
            doc.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);
            y += rowHeight;

            // Page break
            if (y > pageHeight - 60) {
                doc.addPage();
                y = margin;
            }
        });

        // Draw table border
        const tableHeight = y - tableTop;
        drawBox(margin, tableTop, contentWidth, tableHeight);

        // Vertical lines for columns
        colX = margin;
        cols.forEach((col) => {
            colX += col.width;
            if (colX < margin + contentWidth) {
                doc.line(colX, tableTop, colX, tableTop + tableHeight);
            }
        });

        y += 3;

        // ========== TOTALS SECTION ==========
        const totalsWidth = 80;
        const totalsX = pageWidth - margin - totalsWidth;

        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");

        // Subtotal
        doc.text("Subtotal:", totalsX, y + 5);
        doc.text("Rs." + formatCurrency(subtotal), pageWidth - margin - 3, y + 5, { align: "right" });
        y += 5;

        // Tax
        doc.text(`Tax (GST ${taxRate}%):`, totalsX, y + 5);
        doc.text("Rs." + formatCurrency(totalTax), pageWidth - margin - 3, y + 5, { align: "right" });
        y += 5;

        // Shipping
        if (order.shipping_amount > 0) {
            doc.text("Shipping:", totalsX, y + 5);
            doc.text("Rs." + formatCurrency(order.shipping_amount), pageWidth - margin - 3, y + 5, { align: "right" });
            y += 5;
        }

        // Discount
        if (order.discount_amount > 0) {
            doc.text("Discount:", totalsX, y + 5);
            doc.text(`Rs. ${formatCurrency(order.discount_amount)}`, pageWidth - margin - 3, y + 5, { align: "right" });
            y += 5;
        }

        // Total
        y += 2;
        doc.setDrawColor(0, 0, 0);
        doc.line(totalsX, y, pageWidth - margin, y);
        y += 2;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("TOTAL:", totalsX, y + 5);
        doc.text("Rs." + formatCurrency(order.total_amount), pageWidth - margin - 3, y + 5, { align: "right" });
        y += 10;

        // ========== AMOUNT IN WORDS ==========
        drawBox(margin, y, contentWidth, 10);
        doc.setFontSize(8);
        doc.setFont("helvetica", "italic");
        doc.text(`Amount in Words: ${numberToWords(order.total_amount)}`, margin + 3, y + 6);
        y += 15;

        // ========== FOOTER ==========
        doc.setFontSize(7);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 100, 100);
        doc.text("This is a computer generated invoice and does not require a signature.", margin, y);
        doc.text("Thank you for shopping with Glanz Ecommerce!", margin, y + 4);

        // Authorized Signatory (right side)
        doc.setTextColor(0, 0, 0);
        doc.text("For Glanz Ecommerce", pageWidth - margin - 40, y);
        doc.text("Authorized Signatory", pageWidth - margin - 40, y + 10);

        const pdfOutput = doc.output("arraybuffer");
        const pdfBlob = new Uint8Array(pdfOutput);

        return new Response(pdfBlob, {
            headers: {
                ...corsHeaders,
                "Content-Type": "application/pdf",
                "Content-Disposition": `inline; filename="${invoiceNumber}.pdf"`,
            },
        });
    } catch (error: any) {
        console.error("Invoice generation error:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 500,
        });
    }
});
