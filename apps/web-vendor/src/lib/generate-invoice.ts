/**
 * Frontend Invoice PDF Generator (Vendor)
 * Generates a professional Tax Invoice using jsPDF, matching admin Edge Function styling.
 * Includes barcode for tracking/AWB numbers using JsBarcode.
 */

import { jsPDF } from "jspdf";
import JsBarcode from "jsbarcode";

// ─── Types ───────────────────────────────────────────────────────────

interface InvoiceOrderItem {
    product_name: string;
    variant_name: string | null;
    hsn_code?: string | null;
    quantity: number;
    unit_price: number;
    total_price: number;
    variant?: {
        color?: { color_name: string } | null;
        size?: { size_name: string } | null;
    } | null;
}

interface InvoiceShippingAddress {
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2?: string | null;
    city: string;
    state: string;
    pincode: string;
}

interface InvoiceVendor {
    store_name: string;
    address_line1?: string | null;
    address_line2?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    gst_number?: string | null;
    pan_number?: string | null;
}

interface InvoiceCustomer {
    full_name?: string | null;
}

export interface InvoiceData {
    id: string;
    order_number: string;
    invoice_number?: string | null;
    created_at: string;
    total_amount: number;
    subtotal: number;
    tax_amount: number;
    shipping_amount: number;
    discount_amount: number;
    tracking_number?: string | null;
    awb_id?: string | null;
    order_items: InvoiceOrderItem[];
    shipping_address?: InvoiceShippingAddress | null;
    customer?: InvoiceCustomer | null;
    vendor?: InvoiceVendor | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
    return amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function numberToWords(num: number): string {
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
    const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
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
    if (paisa > 0) result += " and " + convert(paisa) + " Paisa";
    return result + " Only";
}

/**
 * Generate a barcode image as a data URL using JsBarcode on a hidden canvas.
 */
function generateBarcodeDataUrl(text: string): string | null {
    try {
        // Ensure text is a string
        const barcodeText = String(text || "").trim();
        if (!barcodeText) return null;

        const canvas = document.createElement("canvas");
        JsBarcode(canvas, barcodeText, {
            format: "CODE128",
            width: 2,
            height: 50,
            displayValue: true,
            fontSize: 14,
            margin: 5,
        });
        return canvas.toDataURL("image/png");
    } catch (err) {
        console.error("Barcode generation failed for:", text, err);
        return null;
    }
}

// ─── Logo helper ─────────────────────────────────────────────────────

let cachedLogoBase64: string | null = null;

async function getLogoBase64(): Promise<string | null> {
    if (cachedLogoBase64) return cachedLogoBase64;
    
    // Try both absolute and relative paths just in case
    const paths = ["/logo.png", "logo.png"];
    
    for (const path of paths) {
        try {
            const response = await fetch(path);
            if (!response.ok) continue;
            const blob = await response.blob();
            
            return await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const result = reader.result as string;
                    if (result && result.startsWith("data:image")) {
                        cachedLogoBase64 = result;
                        resolve(result);
                    } else {
                        resolve(null);
                    }
                };
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(blob);
            });
        } catch (err) {
            console.error(`Failed to fetch logo from ${path}:`, err);
        }
    }
    return null;
}

// ─── Main Generator ──────────────────────────────────────────────────

export async function generateInvoicePDF(order: InvoiceData): Promise<Blob> {
    console.log("[InvoiceGen] Generating for order:", order.order_number, "Tracking:", order.tracking_number, "AWB:", order.awb_id);
    
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 10;
    const contentWidth = pageWidth - 2 * margin;
    let y = margin;

    const drawBox = (x: number, yPos: number, w: number, h: number) => {
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.2);
        doc.rect(x, yPos, w, h);
    };

    // ═══════ HEADER ═══════
    const headerHeight = 20;
    drawBox(margin, y, contentWidth, headerHeight);

    // Logo
    const logoBase64 = await getLogoBase64();
    if (logoBase64) {
        try {
            const imgProps = doc.getImageProperties(logoBase64);
            const logoH = 14;
            const aspect = imgProps.width / imgProps.height;
            const logoW = aspect * logoH;
            // Let jspdf auto-detect format instead of forcing "PNG"
            doc.addImage(logoBase64, margin + 3, y + 3, logoW, logoH, undefined, "FAST");

            doc.setFontSize(14);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(218, 61, 52);
            doc.text("GLANZ", margin + 3 + logoW + 4, y + 2 + logoH / 2, { baseline: "middle" });
        } catch (err) {
            console.error("[InvoiceGen] Logo addImage failed:", err);
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(218, 61, 52);
            doc.text("GLANZ", margin + 3, y + 10);
        }
    } else {
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(218, 61, 52);
        doc.text("GLANZ ECOMMERCE", margin + 3, y + 10);
    }

    // Title
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text("Tax Invoice", pageWidth / 2, y + 7, { align: "center" });

    // Invoice Meta
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    const invoiceNo = order.invoice_number || order.order_number;
    doc.text(`Invoice No: ${invoiceNo}`, pageWidth - margin - 3, y + 5, { align: "right" });
    doc.text(`Date: ${formatDate(order.created_at)}`, pageWidth - margin - 3, y + 10, { align: "right" });
    doc.text(`Order No: ${order.order_number}`, pageWidth - margin - 3, y + 15, { align: "right" });

    y += headerHeight;

    // ═══════ BARCODE (Vendor Only) ═══════
    const trackingId = order.tracking_number || order.awb_id;
    if (trackingId) {
        const barcodeBoxHeight = 22;
        drawBox(margin, y, contentWidth, barcodeBoxHeight);
        
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 0, 0);
        doc.text("Shipping/Tracking ID:", margin + 3, y + 5);
        
        const barcodeUrl = generateBarcodeDataUrl(trackingId);
        if (barcodeUrl) {
            try {
                doc.addImage(barcodeUrl, "PNG", margin + 45, y + 1, 80, 20, undefined, "FAST");
            } catch (err) {
                console.error("[InvoiceGen] Barcode addImage failed:", err);
                doc.setFont("helvetica", "normal");
                doc.text(String(trackingId), margin + 45, y + 10);
            }
        } else {
            // Fallback for missing canvas/JsBarcode failure
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);
            doc.text(String(trackingId), margin + 45, y + 12);
        }
        y += barcodeBoxHeight;
    }

    // ═══════ SELLER & BUYER INFO ═══════
    const halfWidth = contentWidth / 2;
    const infoBoxHeight = 35;

    // Sold By
    drawBox(margin, y, halfWidth, infoBoxHeight);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text("Sold By:", margin + 3, y + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    let sellerY = y + 10;
    const v = order.vendor;
    doc.text(v?.store_name || "Glanz Vendor", margin + 3, sellerY); sellerY += 4;
    if (v?.address_line1) { doc.text(v.address_line1, margin + 3, sellerY); sellerY += 4; }
    if (v?.city || v?.state) { doc.text(`${v?.city || ""}, ${v?.state || ""} - ${v?.pincode || ""}`, margin + 3, sellerY); sellerY += 4; }
    if (v?.gst_number) { doc.text(`GSTIN: ${v.gst_number}`, margin + 3, sellerY); sellerY += 4; }
    if (v?.pan_number) { doc.text(`PAN: ${v.pan_number}`, margin + 3, sellerY); }

    // Shipping Address
    drawBox(margin + halfWidth, y, halfWidth, infoBoxHeight);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Shipping Address:", margin + halfWidth + 3, y + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    let buyerY = y + 10;
    const s = order.shipping_address;
    doc.text(s?.full_name || order.customer?.full_name || "Customer", margin + halfWidth + 3, buyerY); buyerY += 4;
    if (s?.address_line1) { doc.text(s.address_line1, margin + halfWidth + 3, buyerY); buyerY += 4; }
    if (s?.city || s?.state) { doc.text(`${s?.city || ""}, ${s?.state || ""} - ${s?.pincode || ""}`, margin + halfWidth + 3, buyerY); buyerY += 4; }
    if (s?.phone) { doc.text(`Phone: ${s.phone}`, margin + halfWidth + 3, buyerY); }

    y += infoBoxHeight;

    // ═══════ PRODUCT TABLE ═══════
    const tableTop = y;
    const tableHeaderHeight = 8;
    const rowHeight = 7;

    const cols = [
        { header: "S.No", width: 10 },
        { header: "Description", width: 85 },
        { header: "Qty", width: 15 },
        { header: "Unit Price (Rs)", width: 25 },
        { header: "Tax (Rs)", width: 30 },
        { header: "Amount (Rs)", width: 25 },
    ];

    // Header row
    doc.setFillColor(240, 240, 240);
    doc.rect(margin, y, contentWidth, tableHeaderHeight, "FD");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    let colX = margin;
    cols.forEach((col) => {
        doc.text(col.header, colX + 2, y + 5.5);
        colX += col.width;
    });
    y += tableHeaderHeight;

    // Data rows
    const taxRate = 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    let subtotal = 0;
    let totalTax = 0;
    const pageHeight = doc.internal.pageSize.getHeight();

    (order.order_items || []).forEach((item, index) => {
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

        // Description — show color & size if available, else fall back to variant_name
        let desc = item.product_name;
        const colorName = item.variant?.color?.color_name;
        const sizeName = item.variant?.size?.size_name;
        if (colorName || sizeName) {
            const parts: string[] = [];
            if (colorName) parts.push(colorName);
            if (sizeName) parts.push(sizeName);
            desc += ` (${parts.join(", ")})`;
        } else if (item.variant_name) {
            desc += ` (${item.variant_name})`;
        }
        if (item.hsn_code) desc += ` | HSN: ${item.hsn_code}`;
        if (desc.length > 50) desc = desc.substring(0, 47) + "...";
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

        // Page break check
        if (y > pageHeight - 60) {
            doc.addPage();
            y = margin;
        }
    });

    // Table border
    const tableHeight = y - tableTop;
    drawBox(margin, tableTop, contentWidth, tableHeight);

    // Vertical lines
    colX = margin;
    cols.forEach((col) => {
        colX += col.width;
        if (colX < margin + contentWidth) {
            doc.line(colX, tableTop, colX, tableTop + tableHeight);
        }
    });

    y += 3;

    // ═══════ TOTALS ═══════
    const totalsWidth = 80;
    const totalsX = pageWidth - margin - totalsWidth;

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0, 0, 0);

    doc.text("Subtotal:", totalsX, y + 5);
    doc.text("Rs." + formatCurrency(subtotal), pageWidth - margin - 3, y + 5, { align: "right" });
    y += 5;

    doc.text(`Tax (GST ${taxRate}%):`, totalsX, y + 5);
    doc.text("Rs." + formatCurrency(totalTax), pageWidth - margin - 3, y + 5, { align: "right" });
    y += 5;

    if (order.shipping_amount > 0) {
        doc.text("Shipping:", totalsX, y + 5);
        doc.text("Rs." + formatCurrency(order.shipping_amount), pageWidth - margin - 3, y + 5, { align: "right" });
        y += 5;
    }

    if (order.discount_amount > 0) {
        doc.text("Discount:", totalsX, y + 5);
        doc.text("-Rs." + formatCurrency(order.discount_amount), pageWidth - margin - 3, y + 5, { align: "right" });
        y += 5;
    }

    // Grand Total line
    y += 2;
    doc.setDrawColor(0, 0, 0);
    doc.line(totalsX, y, pageWidth - margin, y);
    y += 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("TOTAL:", totalsX, y + 5);
    doc.text("Rs." + formatCurrency(order.total_amount), pageWidth - margin - 3, y + 5, { align: "right" });
    y += 10;

    // ═══════ AMOUNT IN WORDS ═══════
    drawBox(margin, y, contentWidth, 10);
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.text(`Amount in Words: ${numberToWords(order.total_amount)}`, margin + 3, y + 6);
    y += 15;

    // ═══════ FOOTER ═══════
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text("This is a computer generated invoice and does not require a signature.", margin, y);
    doc.text("Thank you for shopping with Glanz Ecommerce!", margin, y + 4);

    doc.setTextColor(0, 0, 0);
    doc.text("For Glanz Ecommerce", pageWidth - margin - 40, y);
    doc.text("Authorized Signatory", pageWidth - margin - 40, y + 10);

    return doc.output("blob");
}
