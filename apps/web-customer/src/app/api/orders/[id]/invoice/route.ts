
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import PDFDocument from "pdfkit";
import bwipjs from "bwip-js";
import path from "path";
import fs from "fs";

// Constants
const BRAND_BLUE = "#2e338e";
const BRAND_RED = "#da3d34";
const NEUTRAL_GRAY = "#f3f4f6";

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

// Helper to generate barcode as buffer
async function generateBarcode(text: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        bwipjs.toBuffer({
            bcid: 'code128',       // Barcode type
            text: text,            // Text to encode
            scale: 5,              // 5x scaling factor for better scannability
            height: 15,            // Bar height, in millimeters
            includetext: true,     // Show human-readable text
            textxalign: 'center',  // Always good to set this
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
    try {
        const { id } = await params;
        const supabase = createAdminClient();

        // 1. Fetch Order Data
        console.log("[Customer Invoice API] Fetching Order ID:", id);
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("*")
            .eq("id", id)
            .single();

        if (orderError) {
            console.error("[Customer Invoice API] Order Fetch Error:", orderError);
            return NextResponse.json({ error: "Order not found", details: orderError.message }, { status: 404 });
        }
        if (!order) {
            console.error("[Customer Invoice API] Order not found in DB");
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // 1b. Fetch Vendor and Customer manually
        console.log("[Customer Invoice API] Fetching Vendor and Customer...");
        const [vendorRes, customerRes] = await Promise.all([
            supabase.from("vendors").select("*").eq("id", order.vendor_id).single(),
            supabase.from("users").select("*").eq("id", order.customer_id).single()
        ]);

        if (vendorRes.error) console.error("[Customer Invoice API] Vendor Fetch Error:", vendorRes.error);
        if (customerRes.error) console.error("[Customer Invoice API] Customer Fetch Error:", customerRes.error);

        const fullOrder = {
            ...order,
            vendor: vendorRes.data,
            customer: customerRes.data
        };

        // 2. Fetch Order Items
        console.log("[Customer Invoice API] Fetching Items...");
        const { data: orderItems } = await supabase
            .from("order_items")
            .select("*")
            .eq("order_id", id);

        // Fonts setup - resolve BEFORE creating PDFDocument to avoid Helvetica fallback
        console.log("[Customer Invoice API] Checking local fonts...");
        const fontsDir = path.join(process.cwd(), "public", "fonts");
        const regularFont = path.join(fontsDir, "Roboto-Regular.ttf");
        const boldFont = path.join(fontsDir, "Roboto-Bold.ttf");
        
        console.log("[Customer Invoice API] Font Paths:", { regularFont, boldFont });
        const hasRegular = fs.existsSync(regularFont);
        const hasBold = fs.existsSync(boldFont);
        console.log("[Customer Invoice API] Found Regular:", hasRegular, "Found Bold:", hasBold);

        const hasCustomFonts = hasRegular && hasBold;

        // 3. Prepare PDF
        console.log("[Customer Invoice API] Initializing PDF Kit...");
        const doc = new PDFDocument({ 
            margin: 40, 
            size: "A4",
            // FORCE use of custom font to avoid any internal Helvetica fallback
            font: hasRegular ? regularFont : undefined
        } as any);
        const chunks: Buffer[] = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        
        const pdfPromise = new Promise<Buffer>((resolve, reject) => {
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", (err) => reject(err));
        });

        // helper to set font - NO GLOBAL FALLBACK TO HELVETICA
        const setFont = (isBold = false, size = 10) => {
            if (isBold && hasBold) {
                doc.font(boldFont).fontSize(size);
            } else if (hasRegular) {
                doc.font(regularFont).fontSize(size);
            } else {
                // Last resort only, should be avoided
                doc.fontSize(size);
            }
        };

        const pageWidth = doc.page.width;
        const margin = 40;
        const contentWidth = pageWidth - (margin * 2);

        // Immediately set font
        setFont(false, 10);
        console.log("[Customer Invoice API] Starting Header...");

        // --- Header Section ---
        // Logo
        const logoPath = path.join(process.cwd(), "public", "logo.png");
        if (fs.existsSync(logoPath)) {
            doc.image(logoPath, margin, margin, { height: 35 });
        }

        // Brand Name "GLANZ" - reduce spacing (from 65 to 45)
        doc.fillColor(BRAND_RED);
        if (hasBold) doc.font(boldFont);
        
        doc.fontSize(22)
           .text("GLANZ", margin + 45, margin + 8);

        // Tax Invoice Title
        doc.fillColor("#000000");
        setFont(true, 16);
        doc.text("TAX INVOICE", 0, margin + 10, { align: "center", width: pageWidth });

        // Invoice Meta (Right side)
        const metaX = pageWidth - margin - 150;
        setFont(false, 8);
        doc.fillColor("#666666")
           .text(`Invoice No: ${fullOrder.invoice_number || fullOrder.order_number}`, metaX, margin, { align: "right", width: 150 });
        doc.text(`Date: ${formatDate(fullOrder.created_at)}`, metaX, margin + 12, { align: "right", width: 150 });
        doc.text(`Order ID: ${fullOrder.order_number}`, metaX, margin + 24, { align: "right", width: 150 });

        doc.moveDown(4);
        const yAfterHeader = doc.y;

        // --- Addresses Section ---
        const colWidth = contentWidth / 2 - 10;
        
        // Sold By
        doc.font("Helvetica-Bold").fontSize(10).fillColor("#000000").text("Sold By:", margin, yAfterHeader);
        doc.font("Helvetica").fontSize(9);
        const vendor = fullOrder.vendor || {};
        doc.text(vendor.store_name || "Glanz Ecommerce", margin, doc.y + 2);
        doc.text(vendor.address_line1 || "", margin, doc.y + 1);
        if (vendor.address_line2) doc.text(vendor.address_line2, margin, doc.y + 1);
        doc.text(`${vendor.city || ""}, ${vendor.state || ""} - ${vendor.pincode || ""}`, margin, doc.y + 1);
        if (vendor.gst_number) {
            doc.font("Helvetica-Bold").text(`GSTIN: ${vendor.gst_number}`, margin, doc.y + 3);
        }

        // Shipping Address (Right)
        const rightColX = margin + colWidth + 20;
        doc.font("Helvetica-Bold").fontSize(10).text("Shipping Address:", rightColX, yAfterHeader);
        doc.font("Helvetica").fontSize(9);
        const ship = fullOrder.shipping_address || {};
        doc.text(ship.full_name || fullOrder.customer?.full_name || "Customer", rightColX, doc.y + 2);
        doc.text(ship.address_line1 || "", rightColX, doc.y + 1);
        if (ship.address_line2) doc.text(ship.address_line2, rightColX, doc.y + 1);
        doc.text(`${ship.city || ""}, ${ship.state || ""} - ${ship.pincode || ""}`, rightColX, doc.y + 1);
        if (ship.phone) doc.text(`Phone: ${ship.phone}`, rightColX, doc.y + 1);

        doc.moveDown(3);

        // --- Barcode Section ---
        const trackingId = fullOrder.tracking_number || fullOrder.awb_id;
        if (trackingId) {
            try {
                const barcodeBuffer = await generateBarcode(trackingId);
                doc.fontSize(8).font("Helvetica-Bold").text("Tracking ID:", margin, doc.y);
                doc.image(barcodeBuffer, margin + 60, doc.y - 12, { width: 120 });
                doc.moveDown(3);
            } catch (e) {
                console.error("Barcode gen error:", e);
            }
        }

        // --- Items Table ---
        const tableY = doc.y;
        const tableHeaderHeight = 20;
        
        // Header Background
        doc.rect(margin, tableY, contentWidth, tableHeaderHeight).fill(NEUTRAL_GRAY);
        doc.fillColor("#000000").font("Helvetica-Bold").fontSize(8);
        
        const cols = [
            { label: "Sl.", x: margin + 5, w: 20 },
            { label: "Description", x: margin + 25, w: 200 },
            { label: "Qty", x: margin + 225, w: 30, align: 'center' },
            { label: "Unit Price", x: margin + 255, w: 70, align: 'right' },
            { label: "Tax Rate", x: margin + 325, w: 50, align: 'center' },
            { label: "Amount", x: margin + 375, w: contentWidth - 375, align: 'right' }
        ];

        cols.forEach(col => {
            doc.text(col.label, col.x, tableY + 6, { width: col.w, align: col.align as any || 'left' });
        });

        let currentY = tableY + tableHeaderHeight;
        doc.font("Helvetica").fontSize(8);

        (orderItems || []).forEach((item, index) => {
            const rowHeight = 25;
            
            // Alternating row background
            if (index % 2 === 1) {
                doc.rect(margin, currentY, contentWidth, rowHeight).fill("#fafafa");
            }
            doc.fillColor("#000000");

            doc.text((index + 1).toString(), cols[0].x, currentY + 8);
            
            let desc = item.product_name;
            if (item.variant_name) desc += ` (${item.variant_name})`;
            if (item.hsn_code) desc += `\nHSN: ${item.hsn_code}`;
            doc.text(desc, cols[1].x, currentY + 6, { width: cols[1].w });

            doc.text(item.quantity.toString(), cols[2].x, currentY + 8, { width: cols[2].w, align: 'center' });
            doc.text(formatCurrency(item.unit_price), cols[3].x, currentY + 8, { width: cols[3].w, align: 'right' });
            doc.text("18%", cols[4].x, currentY + 8, { width: cols[4].w, align: 'center' });
            doc.text(formatCurrency(item.total_price), cols[5].x, currentY + 8, { width: cols[5].w, align: 'right' });

            currentY += rowHeight;
            doc.strokeColor("#eeeeee").lineWidth(0.5).moveTo(margin, currentY).lineTo(margin + contentWidth, currentY).stroke();
        });

        // Table Borders
        doc.strokeColor("#cccccc").lineWidth(0.5).rect(margin, tableY, contentWidth, currentY - tableY).stroke();

        doc.moveDown(2);

        // --- Totals ---
        const totalBoxWidth = 150;
        const totalBoxX = pageWidth - margin - totalBoxWidth;
        const totalBoxY = doc.y;

        doc.font("Helvetica-Bold").fontSize(10);
        doc.text("ORDER TOTAL:", totalBoxX, totalBoxY);
        doc.fontSize(12).fillColor(BRAND_BLUE).text(formatCurrency(fullOrder.total_amount), totalBoxX, totalBoxY, { align: "right", width: totalBoxWidth });

        doc.moveDown(2);
        doc.fillColor("#000000").fontSize(8);
        if (hasRegular) doc.font(regularFont);
        doc.text("This is a computer generated invoice and does not require a signature.", margin, doc.y, { align: "center", width: contentWidth });

        // Footer Signatory
        doc.moveDown(2);
        const sigX = pageWidth - margin - 150;
        doc.font("Helvetica-Bold").fontSize(9).text("For Glanz Ecommerce", sigX, doc.y, { align: "right", width: 150 });
        doc.moveDown(4);
        doc.font("Helvetica").text("Authorized Signatory", sigX, doc.y, { align: "right", width: 150 });

        // --- Finalize ---
        doc.end();
        const pdfContent = await pdfPromise;

        return new NextResponse(pdfContent as any, {
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="Invoice-${fullOrder.order_number}.pdf"`,
            },
        });

    } catch (error: any) {
        console.error("CRITICAL INVOICE ERROR (web-customer):", {
            message: error.message,
            stack: error.stack
        });
        return NextResponse.json({ 
            error: "Invoice generation failed", 
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        }, { status: 500 });
    }
}
