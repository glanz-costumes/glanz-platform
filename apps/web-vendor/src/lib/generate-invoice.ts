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
    coupon_code?: string | null;
    coupon_name?: string | null;
    tracking_number?: string | null;
    awb_id?: string | null;
    weight?: number | null;
    delivery_station?: string | null;
    sector?: string | null;
    sort_zone?: string | null;
    label_size?: string | null;
    estimated_delivery_date?: string | null;
    shipped_at?: string | null;
    payment_method?: string | null;
    payment_transaction_id?: string | null;
    payment_date?: string | null;
    order_items: InvoiceOrderItem[];
    shipping_address?: InvoiceShippingAddress | null;
    customer?: InvoiceCustomer | null;
    vendor?: InvoiceVendor | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────

const STATE_CODES: Record<string, string> = {
    "Andhra Pradesh": "37",
    "Arunachal Pradesh": "12",
    "Assam": "18",
    "Bihar": "10",
    "Chhattisgarh": "22",
    "Goa": "30",
    "Gujarat": "24",
    "Haryana": "06",
    "Himachal Pradesh": "02",
    "Jharkhand": "20",
    "Karnataka": "29",
    "Kerala": "32",
    "Madhya Pradesh": "23",
    "Maharashtra": "27",
    "Manipur": "14",
    "Meghalaya": "17",
    "Mizoram": "15",
    "Nagaland": "13",
    "Odisha": "21",
    "Punjab": "03",
    "Rajasthan": "08",
    "Sikkim": "11",
    "Tamil Nadu": "33",
    "Telangana": "36",
    "Tripura": "16",
    "Uttar Pradesh": "09",
    "Uttarakhand": "05",
    "West Bengal": "19",
    "Andaman and Nicobar Islands": "35",
    "Chandigarh": "04",
    "Dadra and Nagar Haveli and Daman and Diu": "26",
    "Delhi": "07",
    "Jammu and Kashmir": "01",
    "Ladakh": "38",
    "Lakshadweep": "31",
    "Puducherry": "34"
};

function getStateCode(stateName: string | null | undefined): string {
    if (!stateName) return "N/A";
    const normalized = stateName.trim();
    return STATE_CODES[normalized] || "N/A";
}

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
    let result = (convert(rupees) || "Zero") + (rupees === 1 ? " Rupee" : " Rupees");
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
        const discountLabel = order.coupon_code ? `Discount (${order.coupon_code}):` : "Discount:";
        doc.text(discountLabel, totalsX, y + 5);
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

/**
 * Generate a 2-page Amazon-style Vendor Label/Invoice
 * Page 1: Shipping Label
 * Page 2: Tax Invoice
 */
export async function generateVendorLabelPDF(order: InvoiceData): Promise<Blob> {
    console.log("[VendorLabel] Generating for order:", order.order_number);
    
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    const contentWidth = pageWidth - 2 * margin;

    const drawBox = (x: number, y: number, w: number, h: number, fill = false) => {
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.3);
        if (fill) {
            doc.setFillColor(240, 240, 240);
            doc.rect(x, y, w, h, "FD");
        } else {
            doc.rect(x, y, w, h);
        }
    };

    // ════════════════════════════════════════════════════════════════
    // PAGE 1: SHIPPING LABEL
    // ════════════════════════════════════════════════════════════════
    let y = margin;

    // Logo & Header Area
    const logoBase64 = await getLogoBase64();
    if (logoBase64) {
        try {
            const logoH = 15;
            const imgProps = doc.getImageProperties(logoBase64);
            const aspect = imgProps.width / imgProps.height;
            const logoW = aspect * logoH;
            doc.addImage(logoBase64, margin + 2, y + 2, logoW, logoH, undefined, "FAST");
            
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(218, 61, 52);
            doc.text("GLANZ", margin + logoW + 5, y + 2 + logoH / 2, { baseline: "middle" });
        } catch (err) {
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(218, 61, 52);
            doc.text("GLANZ", margin + 2, y + 10);
        }
    }
    
    doc.setFontSize(24);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.text("SUR", pageWidth - margin - 5, y + 12, { align: "right" });
    
    y += 20;

    // Barcode Area
    const barcodeBoxH = 35;
    drawBox(margin, y, contentWidth, barcodeBoxH);
    const trackingId = order.awb_id || order.tracking_number || order.order_number;
    const barcodeUrl = generateBarcodeDataUrl(trackingId);
    if (barcodeUrl) {
        // Center barcode and reduce width (from full width to 120mm)
        const barcodeW = 120;
        const barcodeX = margin + (contentWidth - barcodeW) / 2;
        doc.addImage(barcodeUrl, "PNG", barcodeX, y + 2, barcodeW, barcodeBoxH - 8, undefined, "FAST");
    }
    // Redundant text removed as JsBarcode includes it in the image (displayValue: true)
    
    y += barcodeBoxH + 5;

    // Courier Info Boxes
    const colW = contentWidth / 4;
    const boxH = 15;
    
    // Weight
    drawBox(margin, y, colW, boxH);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Weight:", margin + 2, y + 5);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`${order.weight || "0.000"} kgs`, margin + 2, y + 12);
    
    // Size
    drawBox(margin + colW, y, colW, boxH);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Size:", margin + colW + 2, y + 5);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(order.label_size || "LARGE", margin + colW + 2, y + 12);
    
    // Date
    drawBox(margin + 2 * colW, y, colW, boxH);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Est. Delivery:", margin + 2 * colW + 2, y + 5);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    // Use estimated_delivery_date if available
    const displayDate = order.estimated_delivery_date || order.shipped_at || order.created_at;
    doc.text(formatDate(displayDate), margin + 2 * colW + 2, y + 12);
    
    // Payment Mode
    drawBox(margin + 3 * colW, y, colW, boxH);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Payment:", margin + 3 * colW + 2, y + 5);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    const isCOD = order.payment_method === "cash_on_delivery";
    doc.text(isCOD ? "COD" : "PREPAID", margin + 3 * colW + 2, y + 12);
    
    y += boxH + 5;

    // Addresses Area
    const addrBoxH = 45;
    const halfW = contentWidth / 2;
    
    // Ship To
    drawBox(margin, y, halfW, addrBoxH);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("SHIP TO:", margin + 3, y + 7);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    let addrY = y + 13;
    const s = order.shipping_address;
    doc.text(s?.full_name || "Customer", margin + 3, addrY); addrY += 5;
    if (s?.address_line1) {
        const lines = doc.splitTextToSize(s.address_line1 + (s.address_line2 ? ", " + s.address_line2 : ""), halfW - 6);
        doc.text(lines, margin + 3, addrY);
        addrY += lines.length * 5;
    }
    doc.text(`${s?.city || ""}, ${s?.state || ""}`, margin + 3, addrY); addrY += 5;
    doc.setFont("helvetica", "bold");
    doc.text(`PIN: ${s?.pincode || ""}`, margin + 3, addrY);

    // Ship From / Return Address
    drawBox(margin + halfW, y, halfW, addrBoxH);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("SHIP FROM:", margin + halfW + 3, y + 7);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    let fromY = y + 13;
    const v = order.vendor;
    doc.text(v?.store_name || "Glanz Vendor", margin + halfW + 3, fromY); fromY += 4;
    if (v?.address_line1) {
        const lines = doc.splitTextToSize(v.address_line1, halfW - 6);
        doc.text(lines, margin + halfW + 3, fromY);
        fromY += lines.length * 4;
    }
    doc.text(`${v?.city || ""}, ${v?.state || ""} - ${v?.pincode || ""}`, margin + halfW + 3, fromY);
    
    y += addrBoxH + 5;

    // Routing Info Boxes (MUMV Style)
    const routeBoxW = contentWidth / 3;
    const routeBoxH = 25;
    
    drawBox(margin, y, routeBoxW, routeBoxH);
    doc.setFontSize(8);
    doc.text("Delivery Station:", margin + 2, y + 5);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text(order.delivery_station || "MUMV", margin + routeBoxW / 2, y + 18, { align: "center" });
    
    drawBox(margin + routeBoxW, y, routeBoxW, routeBoxH);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Sector:", margin + routeBoxW + 2, y + 5);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text(order.sector || "S-20", margin + routeBoxW + routeBoxW / 2, y + 18, { align: "center" });
    
    drawBox(margin + 2 * routeBoxW, y, routeBoxW, routeBoxH);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Sort Zone:", margin + 2 * routeBoxW + 2, y + 5);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text(order.sort_zone || "MUMV", margin + 2 * routeBoxW + routeBoxW / 2, y + 18, { align: "center" });
    
    y += routeBoxH + 5;

    // Small Item Table
    drawBox(margin, y, contentWidth, 25);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("Items in this package:", margin + 3, y + 5);
    doc.setFont("helvetica", "normal");
    let itemY = y + 10;
    (order.order_items || []).slice(0, 3).forEach((item) => {
        const desc = `${item.product_name} x ${item.quantity}`;
        doc.text(desc, margin + 3, itemY);
        itemY += 4;
    });
    if (order.order_items.length > 3) {
        doc.text(`+ ${order.order_items.length - 3} more items...`, margin + 3, itemY);
    }
    
    // Bottom Border/Footer
    doc.setFontSize(7);
    doc.text("Ordered through glanz.com", pageWidth / 2, pageHeight - 5, { align: "center" });

    // ════════════════════════════════════════════════════════════════
    // PAGE 2: TAX INVOICE
    // ════════════════════════════════════════════════════════════════
    doc.addPage();
    y = margin;

    // Header with Logo
    if (logoBase64) {
        try {
            const logoH = 12;
            const imgProps = doc.getImageProperties(logoBase64);
            const aspect = imgProps.width / imgProps.height;
            const logoW = aspect * logoH;
            doc.addImage(logoBase64, margin, y, logoW, logoH, undefined, "FAST");
            
            doc.setFontSize(14);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(218, 61, 52);
            doc.text("GLANZ", margin + logoW + 4, y + logoH / 2, { baseline: "middle" });
        } catch (e) {
            console.error("Page 2 logo failed:", e);
        }
    }
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Tax Invoice/Bill of Supply/Cash Memo", pageWidth - margin, y + 5, { align: "right" });
    doc.setFontSize(11);
    doc.text("(Triplicate for Supplier)", pageWidth - margin, y + 13, { align: "right" });
    
    y += 25;

    // Addresses & State Codes
    const boxWidth = contentWidth / 2;
    
    // Sold By
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Sold By :", margin, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    let sellerY2 = y + 6;
    doc.text(v?.store_name || "Glanz Vendor", margin, sellerY2); sellerY2 += 5;
    if (v?.address_line1) {
        const lines = doc.splitTextToSize(v.address_line1, boxWidth - 5);
        doc.text(lines, margin, sellerY2);
        sellerY2 += lines.length * 5;
    }
    doc.text(`${v?.city || ""}, ${v?.state || ""} - ${v?.pincode || ""}`, margin, sellerY2); sellerY2 += 7;
    
    doc.setFont("helvetica", "bold");
    if (v?.pan_number) {
        doc.text(`PAN No: ${v.pan_number}`, margin, sellerY2); sellerY2 += 5;
    }
    if (v?.gst_number) {
        doc.text(`GST Registration No: ${v.gst_number}`, margin, sellerY2);
    }
    
    // Billing Address
    let billingY = y;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Billing Address :", pageWidth - margin, billingY, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    billingY += 6;
    doc.text(s?.full_name || "Customer", pageWidth - margin, billingY, { align: "right" }); billingY += 5;
    if (s?.address_line1) {
        const lines = doc.splitTextToSize(s.address_line1, boxWidth - 5);
        lines.forEach((line: string) => {
            doc.text(line, pageWidth - margin, billingY, { align: "right" });
            billingY += 5;
        });
    }
    doc.text(`${s?.city || ""}, ${s?.state || ""}, ${s?.pincode || ""}`, pageWidth - margin, billingY, { align: "right" }); billingY += 7;
    doc.setFont("helvetica", "bold");
    doc.text(`State/UT Code: ${getStateCode(s?.state)}`, pageWidth - margin, billingY, { align: "right" });

    y = Math.max(sellerY2, billingY) + 12;

    // Shipping Address
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Shipping Address :", pageWidth - margin, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    let shipY = y + 6;
    doc.text(s?.full_name || "Customer", pageWidth - margin, shipY, { align: "right" }); shipY += 5;
    if (s?.address_line1) {
        const lines = doc.splitTextToSize(s.address_line1, boxWidth - 5);
        lines.forEach((line: string) => {
            doc.text(line, pageWidth - margin, shipY, { align: "right" });
            shipY += 5;
        });
    }
    doc.text(`${s?.city || ""}, ${s?.state || ""}, ${s?.pincode || ""}`, pageWidth - margin, shipY, { align: "right" }); shipY += 7;
    doc.setFont("helvetica", "bold");
    doc.text(`State/UT Code: ${getStateCode(s?.state)}`, pageWidth - margin, shipY, { align: "right" }); shipY += 6;
    y = Math.max(y + 15, shipY + 10);

    // Middle Meta Info - Improved alignment and spacing
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(`Order Number: ${order.order_number}`, margin, y);
    doc.text(`Order Date: ${formatDate(order.created_at)}`, margin, y + 7);
    
    const metaX = pageWidth / 2 + 10;
    doc.text(`Invoice Number : ${order.invoice_number || order.order_number}`, metaX, y);
    doc.text(`Invoice Details : KL-${order.id.slice(0, 10)}`, metaX, y + 7);
    doc.text(`Invoice Date : ${formatDate(order.created_at)}`, metaX, y + 14);

    y += 24;

    // Itemized Table (Detailed)
    const columns = [
        { header: "Sl.\nNo", w: 8 },
        { header: "Description", w: 75 },
        { header: "Unit\nPrice", w: 18 },
        { header: "Qty", w: 8 },
        { header: "Net\nAmount", w: 18 },
        { header: "Tax\nRate", w: 10 },
        { header: "Tax\nType", w: 12 },
        { header: "Tax\nAmount", w: 18 },
        { header: "Total\nAmount", w: 23 },
    ];

    drawBox(margin, y, contentWidth, 8, true);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    let tx = margin;
    columns.forEach(c => {
        doc.text(c.header, tx + 1, y + 4, { baseline: "middle" });
        tx += c.w;
    });
    
    y += 8;
    const isInterState = s?.state !== v?.state;
    const taxRate = 18;
    let totalTaxAmount = 0;

    (order.order_items || []).forEach((item, i) => {
        const itemTotal = item.total_price;
        const taxVal = itemTotal - (itemTotal / (1 + taxRate / 100));
        const netAmt = itemTotal - taxVal;
        totalTaxAmount += taxVal;

        tx = margin;
        // Sl No
        doc.rect(tx, y, columns[0].w, 20);
        doc.setFontSize(9);
        doc.text((i + 1).toString(), tx + 2, y + 7);
        tx += columns[0].w;
        
        // Description
        doc.rect(tx, y, columns[1].w, 20);
        const hsnText = item.hsn_code ? ` | HSN:${item.hsn_code}` : "";
        const descLines = doc.splitTextToSize(`${item.product_name}${hsnText}`, columns[1].w - 4);
        doc.text(descLines, tx + 2, y + 7);
        tx += columns[1].w;
 
        // Unit Price
        doc.rect(tx, y, columns[2].w, 20);
        doc.text(formatCurrency(netAmt / item.quantity), tx + 2, y + 7);
        tx += columns[2].w;
 
        // Qty
        doc.rect(tx, y, columns[3].w, 20);
        doc.text(item.quantity.toString(), tx + 2, y + 7);
        tx += columns[3].w;
 
        // Net Amount
        doc.rect(tx, y, columns[4].w, 20);
        doc.text(formatCurrency(netAmt), tx + 2, y + 7);
        tx += columns[4].w;
 
        // Tax Rate
        doc.rect(tx, y, columns[5].w, 20);
        doc.text(`${taxRate}%`, tx + 2, y + 7);
        tx += columns[5].w;
 
        // Tax Type
        doc.rect(tx, y, columns[6].w, 20);
        doc.text(isInterState ? "IGST" : "GST", tx + 2, y + 7);
        tx += columns[6].w;
 
        // Tax Amount
        doc.rect(tx, y, columns[7].w, 20);
        doc.text(formatCurrency(taxVal), tx + 2, y + 7);
        tx += columns[7].w;
 
        // Total
        doc.rect(tx, y, columns[8].w, 20);
        doc.text(formatCurrency(itemTotal), tx + 2, y + 7);
 
        y += 20;
    });

    // Subtotal Row
    drawBox(margin, y, contentWidth, 8);
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL:", margin + 2, y + 5);
    doc.text(formatCurrency(order.total_amount), margin + contentWidth - columns[8].w + 2, y + 5);
    
    y += 12;
    doc.setFontSize(10);
    doc.text("Amount in Words:", margin, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(numberToWords(order.total_amount), margin, y + 6);
    
    y += 18;
    // Authorized Signatory Box
    drawBox(margin, y, contentWidth, 30);
    doc.setFont("helvetica", "bold");
    doc.text(`For ${v?.store_name?.toUpperCase() || "VENDOR"}:`, pageWidth - margin - 5, y + 5, { align: "right" });
    doc.text("Authorized Signatory", pageWidth - margin - 5, y + 25, { align: "right" });

    y += 35;
    doc.setFontSize(8);
    doc.text("Whether tax is payable under reverse charge - No", margin, y);

    // Footer Payment Info Box
    y += 5;
    const footerH = 12;
    const hasTxId = !!order.payment_transaction_id && order.payment_transaction_id !== "N/A";
    const footerW1 = hasTxId ? contentWidth * 0.25 : 0;
    const footerW2 = hasTxId ? contentWidth * 0.25 : contentWidth * 0.40;
    const footerW3 = hasTxId ? contentWidth * 0.25 : contentWidth * 0.30;
    const footerW4 = hasTxId ? contentWidth * 0.25 : contentWidth * 0.30;

    let currentFooterX = margin;
    if (hasTxId) {
        drawBox(currentFooterX, y, footerW1, footerH);
        doc.setFontSize(7);
        doc.text("Payment Transaction ID:", currentFooterX + 1, y + 3);
        doc.setFontSize(9);
        doc.text(order.payment_transaction_id!, currentFooterX + 1, y + 8);
        currentFooterX += footerW1;
    }

    drawBox(currentFooterX, y, footerW2, footerH);
    doc.setFontSize(7);
    doc.text("Date & Time:", currentFooterX + 1, y + 3);
    doc.setFontSize(8);
    const pDate = order.payment_date ? new Date(order.payment_date).toLocaleString() : new Date().toLocaleString();
    doc.text(pDate, currentFooterX + 1, y + 8);
    currentFooterX += footerW2;

    drawBox(currentFooterX, y, footerW3, footerH);
    doc.setFontSize(7);
    doc.text("Invoice Value:", currentFooterX + 1, y + 3);
    doc.setFontSize(9);
    doc.text(formatCurrency(order.total_amount), currentFooterX + 1, y + 8);
    currentFooterX += footerW3;

    drawBox(currentFooterX, y, footerW4, footerH);
    doc.setFontSize(7);
    doc.text("Mode of Payment:", currentFooterX + 1, y + 3);
    doc.setFontSize(9);
    const pMethod = order.payment_method === "cash_on_delivery" ? "Cash on Delivery" : "Prepaid / Online";
    doc.text(pMethod, currentFooterX + 1, y + 8);

    return doc.output("blob");
}
