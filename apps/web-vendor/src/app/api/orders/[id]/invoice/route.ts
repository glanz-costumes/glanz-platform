
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getVendorId } from "@/lib/api/auth";
import { createAdminClient } from "@glanz/supabase-client";
import PDFDocument from "pdfkit";
import bwipjs from "bwip-js";
import path from "path";
import fs from "fs";

// Constants
const BRAND_BLUE = "#2e338e";
const BRAND_RED = "#da3d34";
const tableHeaderColor = "#f9fafb";

function formatCurrency(amount: number): string {
    return "Rs. " + new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

async function generateBarcode(text: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        bwipjs.toBuffer({
            bcid: 'code128',
            text: text,
            scale: 5,        // 5x scaling for better scannability
            height: 15,       // Increase bar height (from 10 to 15)
            includetext: true,
            textxalign: 'center',
        }, function (err: Error | string | null, png: Buffer) {
            if (err) reject(err);
            else resolve(png);
        });
    });
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    try {

        // 1. Auth check
        console.log("[Invoice API] Starting Auth for ID:", id);
        const { user, supabase: userSupabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(userSupabase, user.id);
        console.log("[Invoice API] Vendor ID:", vendorId);

        if (!vendorId) {
            return NextResponse.json({ error: "Vendor ID not found for this user" }, { status: 404 });
        }

        const supabase = createAdminClient();

        // 2. Fetch Order Data
        console.log("[Invoice API] Fetching Order from DB for ID:", id);
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("*")
            .eq("id", id)
            .eq("vendor_id", vendorId)
            .single();

        if (orderError) {
            console.error("[Invoice API] Order Fetch Error:", orderError);
            return NextResponse.json({ error: "Order not found", details: orderError.message }, { status: 404 });
        }
        if (!order) {
            console.error("[Invoice API] Order not found in DB");
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // 2b. Fetch Vendor and Customer manually to avoid join issues
        console.log("[Invoice API] Fetching Vendor and Customer...");
        const [vendorRes, customerRes] = await Promise.all([
            supabase.from("vendors").select("*").eq("id", order.vendor_id).single(),
            supabase.from("users").select("*").eq("id", order.customer_id).single()
        ]);

        if (vendorRes.error) console.error("[Invoice API] Vendor Fetch Error:", vendorRes.error);
        if (customerRes.error) console.error("[Invoice API] Customer Fetch Error:", customerRes.error);

        const fullOrder = {
            ...order,
            vendor: vendorRes.data,
            customer: customerRes.data
        };

        // 4. Create PDF
        console.log("[Invoice API] Fetching Items...");
        const { data: orderItems } = await supabase
            .from("order_items")
            .select("*")
            .eq("order_id", id);
        
        // Fonts setup - resolve BEFORE creating PDFDocument to avoid Helvetica fallback
        console.log("[Invoice API] Checking local fonts...");
        const fontsDir = path.join(process.cwd(), "public", "fonts");
        const regularFont = path.join(fontsDir, "Roboto-Regular.ttf");
        const boldFont = path.join(fontsDir, "Roboto-Bold.ttf");
        
        console.log("[Invoice API] Font Paths:", { regularFont, boldFont });
        const hasRegular = fs.existsSync(regularFont);
        const hasBold = fs.existsSync(boldFont);
        console.log("[Invoice API] Found Regular:", hasRegular, "Found Bold:", hasBold);

        const hasCustomFonts = hasRegular && hasBold;

        console.log("[Invoice API] Initializing PDF Kit...");
        const doc = new PDFDocument({ 
            margin: 30, 
            size: "A4",
            // FORCE use of custom font to avoid any internal Helvetica fallback
            font: hasRegular ? regularFont : undefined
        } as any);
        const chunks: Buffer[] = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        const pdfPromise = new Promise<Buffer>((resolve, reject) => {
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);
        });

        // helper to set font - NO GLOBAL FALLBACK TO HELVETICA
        const setFont = (isBold = false, size = 10) => {
            if (isBold && hasBold) {
                doc.font(boldFont).fontSize(size);
            } else if (hasRegular) {
                doc.font(regularFont).fontSize(size);
            } else {
                doc.fontSize(size);
            }
        };

        const pageWidth = doc.page.width;
        const margin = 30;
        const contentWidth = pageWidth - 2 * margin;

        // Immediately set font
        setFont(false, 10);

        // --- Header ---
        const logoPath = path.join(process.cwd(), "public", "logo.png");
        if (fs.existsSync(logoPath)) {
            doc.image(logoPath, margin, margin, { height: 30 });
        }
        
        // Brand Name "GLANZ" - reduce spacing (from 70 to 50)
        doc.fillColor(BRAND_RED);
        if (hasBold) doc.font(boldFont);
        
        doc.fontSize(18).text("GLANZ", margin + 50, margin + 8);
        
        doc.fillColor("#000000");
        setFont(true, 14);
        doc.text("TAX INVOICE", 0, margin + 8, { align: "center", width: pageWidth });

        const metaX = pageWidth - margin - 150;
        setFont(false, 8);
        doc.fillColor("#666666");
        doc.text(`Invoice No: ${fullOrder.invoice_number || fullOrder.order_number}`, metaX, margin, { align: "right", width: 150 });
        doc.text(`Date: ${formatDate(fullOrder.created_at)}`, metaX, margin + 12, { align: "right", width: 150 });
        doc.text(`Order: ${fullOrder.order_number}`, metaX, margin + 24, { align: "right", width: 150 });

        doc.moveDown(4);
        const yTop = doc.y;

        // --- Barcode ---
        const trackingId = fullOrder.tracking_number || fullOrder.awb_id;
        if (trackingId) {
            try {
                const barcode = await generateBarcode(trackingId);
                setFont(true, 7);
                doc.text("TRACKING ID:", margin, yTop);
                doc.image(barcode, margin + 60, yTop - 10, { width: 140 }); // Increase width from 100 to 140
                doc.moveDown(3);
            } catch (e) {}
        }

        const yAfterBarcode = doc.y;

        // --- Addresses ---
        const colW = contentWidth / 2 - 10;
        setFont(true, 9);
        doc.fillColor("#000000").text("Sold By:", margin, yAfterBarcode);
        setFont(false, 8);
        const v = fullOrder.vendor || {};
        doc.text(v.store_name || "Glanz Vendor", margin, doc.y + 2);
        doc.text(v.address_line1 || "", margin, doc.y + 1);
        doc.text(`${v.city || ""}, ${v.state || ""} ${v.pincode || ""}`, margin, doc.y + 1);
        if (v.gst_number) {
            setFont(true, 8);
            doc.text(`GSTIN: ${v.gst_number}`, margin, doc.y + 2);
        }

        setFont(true, 9);
        doc.text("Shipping Address:", margin + colW + 20, yAfterBarcode);
        setFont(false, 8);
        const s = fullOrder.shipping_address || {};
        doc.text(s.full_name || fullOrder.customer?.full_name || "Customer", margin + colW + 20, doc.y + 2);
        doc.text(s.address_line1 || "", margin + colW + 20, doc.y + 1);
        doc.text(`${s.city || ""}, ${s.state || ""} ${s.pincode || ""}`, margin + colW + 20, doc.y + 1);
        if (s.phone) doc.text(`Phone: ${s.phone}`, margin + colW + 20, doc.y + 1);

        doc.moveDown(4);

        // --- Table ---
        const tableY = doc.y;
        const headers = [
            { l: "Sl.", w: 25 },
            { l: "Description", w: 160 },
            { l: "Price", w: 60, a: 'right' },
            { l: "Qty", w: 30, a: 'center' },
            { l: "Net", w: 60, a: 'right' },
            { l: "Tax Rate", w: 50, a: 'center' },
            { l: "Tax", w: 60, a: 'right' },
            { l: "Total", w: 70, a: 'right' }
        ];

        doc.rect(margin, tableY, contentWidth, 18).fill(tableHeaderColor);
        doc.fillColor("#000000");
        setFont(true, 7);
        
        let curX = margin + 5;
        headers.forEach(h => {
            doc.text(h.l, curX, tableY + 6, { width: h.w, align: h.a as any || 'left' });
            curX += h.w;
        });

        let curY = tableY + 18;
        setFont(false, 7);
        const taxRate = 18;

        (orderItems || []).forEach((item, i) => {
            const h = 22;
            if (i % 2 === 1) doc.rect(margin, curY, contentWidth, h).fill("#fafafa");
            doc.fillColor("#000000");

            let x = margin + 5;
            doc.text((i + 1).toString(), x, curY + 7); x += headers[0].w;
            
            let desc = item.product_name;
            if (item.variant_name) desc += ` (${item.variant_name})`;
            if (item.hsn_code) desc += `\nHSN: ${item.hsn_code}`;
            doc.text(desc, x, curY + 6, { width: headers[1].w }); x += headers[1].w;

            const total = item.total_price || (item.unit_price * item.quantity);
            const net = total / (1 + (taxRate / 100));
            const tax = total - net;
            const unit = net / item.quantity;

            doc.text(formatCurrency(unit), x, curY + 7, { width: headers[2].w, align: 'right' }); x += headers[2].w;
            doc.text(item.quantity.toString(), x, curY + 7, { width: headers[3].w, align: 'center' }); x += headers[3].w;
            doc.text(formatCurrency(net), x, curY + 7, { width: headers[4].w, align: 'right' }); x += headers[4].w;
            doc.text(`${taxRate}%`, x, curY + 7, { width: headers[5].w, align: 'center' }); x += headers[5].w;
            doc.text(formatCurrency(tax), x, curY + 7, { width: headers[6].w, align: 'right' }); x += headers[6].w;
            doc.text(formatCurrency(total), x, curY + 7, { width: headers[7].w, align: 'right' });

            curY += h;
            doc.strokeColor("#eeeeee").lineWidth(0.3).moveTo(margin, curY).lineTo(margin + contentWidth, curY).stroke();
        });

        doc.strokeColor("#cccccc").lineWidth(0.5).rect(margin, tableY, contentWidth, curY - tableY).stroke();

        // --- Totals ---
        doc.moveDown(2);
        const totalX = pageWidth - margin - 150;
        doc.fillColor(BRAND_BLUE);
        setFont(true, 11);
        doc.text(`GRAND TOTAL: ${formatCurrency(fullOrder.total_amount)}`, totalX, doc.y, { align: "right", width: 150 });
        
        doc.moveDown(3);
        doc.fillColor("#666666");
        setFont(false, 7);
        doc.text("Computer generated invoice, no signature required.", margin, doc.y, { align: "center", width: contentWidth });

        doc.end();
        const buffer = await pdfPromise;

        return new NextResponse(buffer as any, {
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="Invoice-${fullOrder.order_number}.pdf"`,
            }
        });

    } catch (e: any) {
        console.error("CRITICAL INVOICE ERROR (web-vendor):", {
            message: e.message,
            stack: e.stack,
            id: id
        });
        return NextResponse.json({ 
            error: "Invoice generation failed", 
            details: e.message,
            stack: process.env.NODE_ENV === 'development' ? e.stack : undefined
        }, { status: 500 });
    }
}
