/**
 * Order Detail Page - Shopify-Inspired Design
 * Clean, professional, MNC-level UX with organized information layout
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import { calculateCommission } from "@/lib/commission-calculator";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { PaymentStatusBadge } from "@/components/orders/payment-status-badge";
import { formatCurrency, formatDate } from "@/components/orders/utils";

interface OrderItem {
  id: string;
  product_name: string;
  variant_name: string | null;
  product_image_url: string | null;
  unit_price: number;
  quantity: number;
  total_price: number;
  is_returned: boolean;
}

interface Payment {
  id: string;
  amount: number;
  status: string;
  gateway: string;
  gateway_payment_id?: string | null;
  gateway_order_id?: string | null;
  gateway_signature?: string | null;
  transaction_id: string | null;
  receipt_url: string | null;
  paid_at: string | null;
  created_at: string;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  discount_amount: number;
  commission_amount: number;
  commission_rate: number | null;
  vendor_payable: number;
  plan_at_order_time: string | null;
  payment_method_at_order_time: string | null;
  settlement_status: string | null;
  settlement_id: string | null;
  payout_reference: string | null;
  shipping_address: any;
  customer_notes: string | null;
  vendor_notes: string | null;
  admin_notes: string | null;
  created_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  courier_partner_name: string | null;
  awb_id: string | null;
  courier_notes: string | null;
  vendor: {
    id: string;
    store_name: string;
    business_name: string;
    email: string;
    phone: string;
    subscription_plan: string;
    subscription_status: string | null;
  };
  customer: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
  };
  settlement: {
    id: string;
    settlement_period_start?: string | null;
    settlement_period_end?: string | null;
    settlement_status: string;
    net_settlement_amount: number;
  } | null;
  items: OrderItem[];
  payments: Payment[];
}


export default function OrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = React.useState<Order | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [updating, setUpdating] = React.useState(false);
  const [showStatusModal, setShowStatusModal] = React.useState(false);
  const [showSettlementModal, setShowSettlementModal] = React.useState(false);
  const [newStatus, setNewStatus] = React.useState("");
  const [adminNotes, setAdminNotes] = React.useState("");
  const [verifyingPayment, setVerifyingPayment] = React.useState<string | null>(null);
  
  // Settlement form state
  const [settlementStatus, setSettlementStatus] = React.useState("");
  const [settlementAmount, setSettlementAmount] = React.useState("");
  const [settlementTransactionType, setSettlementTransactionType] = React.useState("");
  const [settlementReference, setSettlementReference] = React.useState("");
  const [settlementNotes, setSettlementNotes] = React.useState("");
  const [showCustomerVendor, setShowCustomerVendor] = React.useState(false);
  const [showShipping, setShowShipping] = React.useState(false);
  const [courierPartnerName, setCourierPartnerName] = React.useState("");
  const [awbId, setAwbId] = React.useState("");
  const [courierNotes, setCourierNotes] = React.useState("");

  React.useEffect(() => {
    fetchOrder();
  }, [orderId]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const generateInvoicePDF = async () => {
    if (!order) return;

    try {
      // Dynamic import for client-side only
      // @ts-expect-error - jspdf is a client-side library, resolved at runtime
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();
      const pageWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      // Convert 32px to mm: 32px * 0.2646mm/px = 8.47mm ≈ 8.5mm
      const margin = 8.5; // 32px margins (all sides)
      const contentWidth = pageWidth - (margin * 2);
      let yPosition = margin;

      // Spacing system (8px increments converted to mm)
      const spacing8 = 2.1;   // 8px = 2.12mm
      const spacing16 = 4.2;  // 16px = 4.24mm
      const spacing24 = 6.4;  // 24px = 6.35mm
      const spacing32 = 8.5;  // 32px = 8.47mm

      // Typography sizes (px to mm conversion, then to points for jsPDF)
      // jsPDF uses points: 1pt = 1/72 inch = 0.3528mm
      // For better precision, we'll use pt directly
      const fontSize12 = 9;   // 12px ≈ 9pt (base text)
      const fontSize11 = 8;   // 11px ≈ 8pt (small labels, section headings)
      const fontSize20 = 15;  // 20px ≈ 15pt (INVOICE title)
      const fontSize18 = 14;  // 18px ≈ 14pt (TOTAL AMOUNT value)
      const fontSize13 = 10;  // 13px ≈ 10pt (company name)

      // Colors (RGB)
      const colorPrimary = [17, 24, 39];      // #111827
      const colorMuted = [107, 114, 128];     // #6B7280
      const colorBorder = [229, 231, 235];    // #E5E7EB
      const colorBgHeader = [249, 250, 251];  // #F9FAFB

      // Helper function to format date for invoice
      const formatInvoiceDate = (dateString: string): string => {
        return new Date(dateString).toLocaleDateString("en-IN", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
      };

      // Helper function to format currency (with "Rs" prefix)
      const formatCurrencyPDF = (amount: number): string => {
        return "Rs " + new Intl.NumberFormat("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(amount);
      };

      // ===== HEADER SECTION =====
      // TOP HEADER ROW: Left block (logo) + Right block (metadata)
      const headerStartY = yPosition;
      let headerMaxY = yPosition;
      
      // LEFT: Logo + INVOICE title
      let logoHeight = 0;
      try {
        const logoUrl = "https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png";
        const logoImg = new Image();
        logoImg.crossOrigin = "anonymous";
        
        await new Promise((resolve, reject) => {
          logoImg.onload = resolve;
          logoImg.onerror = reject;
          logoImg.src = logoUrl;
        });

        // Logo: 28px height max = 7.4mm
        const logoMaxHeight = 7.4;
        logoHeight = Math.min((logoImg.height / logoImg.width) * logoMaxHeight, logoMaxHeight);
        const logoWidth = (logoImg.width / logoImg.height) * logoHeight;
        doc.addImage(logoImg, "PNG", margin, yPosition, logoWidth, logoHeight);
        
        // INVOICE title: 20px, weight 700, color #111827
        doc.setFontSize(fontSize20);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text("INVOICE", margin, yPosition + logoHeight + spacing8);
        headerMaxY = yPosition + logoHeight + spacing8;
      } catch (logoError) {
        console.warn("Could not load logo:", logoError);
        // Fallback: "Glanz" text in 16px bold (12pt)
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text("Glanz", margin, yPosition);
        // INVOICE title
        doc.setFontSize(fontSize20);
        doc.text("INVOICE", margin, yPosition + spacing16);
        headerMaxY = yPosition + spacing16;
      }

      // RIGHT: Metadata block (compact 2-column key/value list, right-aligned)
      const headerRightX = pageWidth - margin;
      const metadataStartY = headerStartY;
      let metadataY = metadataStartY;
      const metadataRowSpacing = 1.6; // 6-8px between rows (1.6mm = ~6px)
      
      // Invoice Number
      doc.setFontSize(fontSize11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("Invoice Number", headerRightX, metadataY, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(order.order_number, headerRightX, metadataY + 4, { align: "right" });
      metadataY += 4 + metadataRowSpacing;

      // Invoice Date
      doc.setFontSize(fontSize11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("Invoice Date", headerRightX, metadataY, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(formatInvoiceDate(order.created_at), headerRightX, metadataY + 4, { align: "right" });
      metadataY += 4 + metadataRowSpacing;

      // Order ID
      doc.setFontSize(fontSize11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("Order ID", headerRightX, metadataY, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(order.order_number, headerRightX, metadataY + 4, { align: "right" });
      metadataY += 4 + metadataRowSpacing;

      // Payment Method
      const paymentMethod = order.payment_method_at_order_time;
      const paymentMethodDisplay = paymentMethod === "cod" || paymentMethod === "cash_on_delivery"
        ? "Cash on Delivery"
        : paymentMethod === "razorpay" || paymentMethod === "online"
        ? "Online Payment"
        : paymentMethod?.toUpperCase() || "N/A";
      
      doc.setFontSize(fontSize11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("Payment Method", headerRightX, metadataY, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(paymentMethodDisplay, headerRightX, metadataY + 4, { align: "right" });
      metadataY += 4 + metadataRowSpacing;

      // Order Type
      const orderType = paymentMethod === "cod" || paymentMethod === "cash_on_delivery" ? "COD" : "UPI";
      doc.setFontSize(fontSize11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("Order Type", headerRightX, metadataY, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(orderType, headerRightX, metadataY + 4, { align: "right" });
      
      headerMaxY = Math.max(headerMaxY, metadataY + 4);
      
      // Divider line below header
      yPosition = headerMaxY + spacing24;
      doc.setLineWidth(0.3);
      doc.setDrawColor(colorBorder[0], colorBorder[1], colorBorder[2]);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += spacing24;

      // ===== BILLING SECTION =====
      // Two equal columns: BILLED FROM (left) and BILLED TO (right)
      const billingStartY = yPosition;
      const columnWidth = (contentWidth - spacing16) / 2; // Equal columns with 16px gap
      const leftColumnX = margin;
      const rightColumnX = margin + columnWidth + spacing16;

      // LEFT COLUMN — BILLED FROM (Vendor)
      doc.setFontSize(fontSize11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      // Section label: 11px uppercase, letter-spacing 0.08em, weight 600
      doc.text("BILLED FROM", leftColumnX, yPosition);
      let vendorY = yPosition + 3.2; // 12px gap between title and content (3.2mm)
      
      const vendor = order.vendor as any;
      let vendorEndY = vendorY;
      if (vendor) {
        // Company name: 13px semibold
        doc.setFontSize(fontSize13);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text(vendor.store_name || vendor.business_name || "Vendor", leftColumnX, vendorY);
        vendorEndY = vendorY + 4.5;
        // Remaining lines: 12px muted
        doc.setFontSize(fontSize12);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
        if (vendor.email) {
          doc.text(vendor.email, leftColumnX, vendorEndY);
          vendorEndY += 4.5;
        }
        if (vendor.phone) {
          doc.text(vendor.phone, leftColumnX, vendorEndY);
          vendorEndY += 4.5;
        }
      }

      // RIGHT COLUMN — BILLED TO (Customer)
      yPosition = billingStartY;
      doc.setFontSize(fontSize11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text("BILLED TO", rightColumnX, yPosition);
      let customerY = yPosition + 3.2; // 12px gap between title and content (3.2mm)
      
      const customer = order.customer as any;
      let customerEndY = customerY;
      if (customer) {
        // Company name: 13px semibold
        doc.setFontSize(fontSize13);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text(customer.full_name || "Customer", rightColumnX, customerY);
        customerEndY = customerY + 4.5;
        // Remaining lines: 12px muted
        doc.setFontSize(fontSize12);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
        if (order.shipping_address) {
          const address = order.shipping_address as any;
          if (address.address_line1) {
            doc.text(address.address_line1, rightColumnX, customerEndY);
            customerEndY += 4.5;
          }
          if (address.address_line2) {
            doc.text(address.address_line2, rightColumnX, customerEndY);
            customerEndY += 4.5;
          }
          if (address.city) {
            const cityLine = `${address.city}${address.state ? `, ${address.state}` : ""} ${address.pincode || ""}`.trim();
            doc.text(cityLine, rightColumnX, customerEndY);
            customerEndY += 4.5;
          }
        }
        if (customer.email) {
          doc.text(customer.email, rightColumnX, customerEndY);
          customerEndY += 4.5;
        }
        if (customer.phone) {
          doc.text(customer.phone, rightColumnX, customerEndY);
          customerEndY += 4.5;
        }
      }

      // Reset color and move to next section
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      yPosition = Math.max(vendorEndY, customerEndY) + spacing24; // 24px spacing after billing block

      // ===== ITEMS TABLE =====
      // Full width table with proper column widths
      const tableStartX = margin;
      const tableEndX = pageWidth - margin;
      // Column widths (in mm): Item Description (auto), Qty (72px=19mm), Unit Price (140px=37mm), Line Total (140px=37mm)
      const qtyColWidth = 19;      // 72px
      const unitPriceColWidth = 37; // 140px
      const lineTotalColWidth = 37; // 140px
      const itemColWidth = contentWidth - qtyColWidth - unitPriceColWidth - lineTotalColWidth;
      
      // Table Header
      // Background: #F9FAFB, text: 11px uppercase, muted, 12px padding
      const headerPadding = 3.2; // 12px padding
      doc.setFillColor(colorBgHeader[0], colorBgHeader[1], colorBgHeader[2]);
      doc.rect(tableStartX, yPosition - headerPadding, contentWidth, headerPadding * 2, "F");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize11);
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      
      // Header row text
      doc.text("ITEM DESCRIPTION", tableStartX + 3.2, yPosition);
      doc.text("QTY", tableStartX + itemColWidth + (qtyColWidth / 2), yPosition, { align: "center" });
      doc.text("UNIT PRICE", tableStartX + itemColWidth + qtyColWidth + unitPriceColWidth, yPosition, { align: "right" });
      doc.text("LINE TOTAL", tableStartX + itemColWidth + qtyColWidth + unitPriceColWidth + lineTotalColWidth, yPosition, { align: "right" });
      
      yPosition += headerPadding;
      // Header bottom border (1px #E5E7EB)
      doc.setLineWidth(0.3);
      doc.setDrawColor(colorBorder[0], colorBorder[1], colorBorder[2]);
      doc.line(tableStartX, yPosition, tableEndX, yPosition);
      yPosition += headerPadding;

      // Body rows: 12px text, 12px padding
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      const bodyRowPadding = 3.2; // 12px padding
      
      if (order.items && order.items.length > 0) {
        order.items.forEach((item: OrderItem, index: number) => {
          const rowStartY = yPosition;
          
          // Item name - use product name, no image rendering
          const itemName = item.variant_name 
            ? `${item.product_name} (${item.variant_name})`
            : item.product_name;
          
          // Split long item names
          const maxWidth = itemColWidth - bodyRowPadding * 2;
          const itemLines = doc.splitTextToSize(itemName, maxWidth);
          const rowActualHeight = Math.max(itemLines.length * 4.5, bodyRowPadding * 2);
          
          // Item description (left-aligned)
          itemLines.forEach((line: string, lineIndex: number) => {
            doc.text(line, tableStartX + bodyRowPadding, rowStartY + bodyRowPadding + (lineIndex * 4.5));
          });
          
          // Quantity (centered)
          doc.text(item.quantity.toString(), tableStartX + itemColWidth + (qtyColWidth / 2), rowStartY + bodyRowPadding, { align: "center" });
          
          // Unit Price (right-aligned)
          doc.text(formatCurrencyPDF(item.unit_price), tableStartX + itemColWidth + qtyColWidth + unitPriceColWidth, rowStartY + bodyRowPadding, { align: "right" });
          
          // Line Total (right-aligned)
          doc.text(formatCurrencyPDF(item.total_price), tableStartX + itemColWidth + qtyColWidth + unitPriceColWidth + lineTotalColWidth, rowStartY + bodyRowPadding, { align: "right" });
          
          yPosition += rowActualHeight;
          
          // Row separator (1px #E5E7EB, except last row)
          if (index < order.items.length - 1) {
            doc.setLineWidth(0.3);
            doc.setDrawColor(colorBorder[0], colorBorder[1], colorBorder[2]);
            doc.line(tableStartX, yPosition, tableEndX, yPosition);
          }
          
          // Check if we need a new page
          if (yPosition > pageHeight - 50) {
            doc.addPage();
            yPosition = margin;
          }
        });
      }
      
      // Table bottom border (1px #E5E7EB)
      doc.setLineWidth(0.3);
      doc.setDrawColor(colorBorder[0], colorBorder[1], colorBorder[2]);
      doc.line(tableStartX, yPosition, tableEndX, yPosition);
      yPosition += spacing24; // 24px spacing after table

      // ===== TOTALS SECTION =====
      // Right-aligned block with fixed width 320px (84.8mm ≈ 85mm)
      const totalsWidth = 85; // 320px
      const totalsStartX = pageWidth - margin - totalsWidth;
      const totalsEndX = pageWidth - margin;
      let totalsY = yPosition;
      
      // Subtotal: Keys muted 12px, Values 12px semibold
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("Subtotal", totalsStartX, totalsY, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(formatCurrencyPDF(order.subtotal), totalsEndX, totalsY, { align: "right" });
      totalsY += 4.5;

      // Tax (GST)
      if (order.tax_amount > 0) {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
        doc.text("Tax (GST)", totalsStartX, totalsY, { align: "right" });
        doc.setFont("helvetica", "bold");
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text(formatCurrencyPDF(order.tax_amount), totalsEndX, totalsY, { align: "right" });
        totalsY += 4.5;
      }

      // Shipping (if applicable)
      if (order.shipping_amount > 0) {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
        doc.text("Shipping", totalsStartX, totalsY, { align: "right" });
        doc.setFont("helvetica", "bold");
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text(formatCurrencyPDF(order.shipping_amount), totalsEndX, totalsY, { align: "right" });
        totalsY += 4.5;
      }

      // Discount (if applicable)
      if (order.discount_amount > 0) {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
        doc.text("Discount", totalsStartX, totalsY, { align: "right" });
        doc.setFont("helvetica", "bold");
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text("-" + formatCurrencyPDF(order.discount_amount), totalsEndX, totalsY, { align: "right" });
        totalsY += 4.5;
      }

      // Divider line (12px top/bottom padding)
      totalsY += 3.2; // 12px top padding
      doc.setLineWidth(0.3);
      doc.setDrawColor(colorBorder[0], colorBorder[1], colorBorder[2]);
      doc.line(totalsStartX, totalsY, totalsEndX, totalsY);
      totalsY += 3.2 + 3.2; // 12px bottom padding + spacing

      // TOTAL AMOUNT: label uppercase 11px, value 18px bold
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize11);
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("TOTAL AMOUNT", totalsStartX, totalsY, { align: "right" });
      doc.setFontSize(fontSize18);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(formatCurrencyPDF(order.total_amount), totalsEndX, totalsY, { align: "right" });
      yPosition = totalsY + spacing24; // 24px spacing after totals

      // ===== PAYMENT & SETTLEMENT SECTION =====
      // Divider line above this section
      doc.setLineWidth(0.3);
      doc.setDrawColor(colorBorder[0], colorBorder[1], colorBorder[2]);
      doc.line(margin, yPosition, tableEndX, yPosition);
      yPosition += spacing24;
      
      // Title: PAYMENT & SETTLEMENT (uppercase 11px)
      doc.setFontSize(fontSize11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text("PAYMENT & SETTLEMENT", margin, yPosition);
      yPosition += spacing16; // 16px spacing after title
      
      // Content grid: 2 columns, each column is key/value stacked
      const paymentColWidth = (contentWidth - spacing16) / 2; // Two equal columns with 16px gap
      const paymentCol1X = margin;
      const paymentCol2X = margin + paymentColWidth + spacing16;
      const paymentRowSpacing = 4.2; // 16px row spacing
      let paymentY = yPosition;
      
      const primaryPayment = order.payments?.[0] || null;
      const paymentStatus = primaryPayment?.status || (paymentMethod === "cod" || paymentMethod === "cash_on_delivery" ? "Pending" : "pending");
      const paymentStatusDisplay = paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1);
      
      // LEFT COLUMN: Payment Method, Payment Status
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize11);
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("Payment Method:", paymentCol1X, paymentY);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(paymentMethodDisplay, paymentCol1X, paymentY + 4.5);
      
      paymentY += 4.5 + paymentRowSpacing;
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize11);
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      doc.text("Payment Status:", paymentCol1X, paymentY);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize12);
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.text(paymentStatusDisplay, paymentCol1X, paymentY + 4.5);
      
      // RIGHT COLUMN: Commission, Net Amount
      paymentY = yPosition;
      
      if (order.commission_amount) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(fontSize11);
        doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
        doc.text("Commission:", paymentCol2X, paymentY);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(fontSize12);
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text(formatCurrencyPDF(order.commission_amount), paymentCol2X, paymentY + 4.5);
        paymentY += 4.5 + paymentRowSpacing;
      }
      
      if (order.vendor_payable) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(fontSize11);
        doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
        doc.text("Net Amount:", paymentCol2X, paymentY);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(fontSize12);
        doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
        doc.text(formatCurrencyPDF(order.vendor_payable), paymentCol2X, paymentY + 4.5);
      }
      
      yPosition = Math.max(paymentY + 4.5, yPosition + (paymentRowSpacing * 2) + 4.5 * 2) + spacing24; // 24px spacing after section

      // ===== FOOTER SECTION =====
      // Thin divider line
      doc.setLineWidth(0.3);
      doc.setDrawColor(colorBorder[0], colorBorder[1], colorBorder[2]);
      doc.line(margin, yPosition, tableEndX, yPosition);
      yPosition += spacing16; // 16px spacing after divider
      
      // Footer content: single line, split layout
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize11);
      doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
      
      // Left: computer-generated note
      doc.text(
        "This is a computer-generated invoice and does not require a signature.",
        margin,
        yPosition
      );
      
      // Right: support email
      doc.text(
        "support@glanzcostumes.com",
        tableEndX,
        yPosition,
        { align: "right" }
      );
      
      // Reset color
      doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);

      // Save PDF
      doc.save(`invoice-${order.order_number}.pdf`);
      toast.success("Invoice downloaded successfully");
    } catch (error: any) {
      console.error("PDF generation error:", error);
      toast.error("Failed to generate invoice", { description: error.message });
    }
  };

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch order");
      }

      const data = await response.json();
      setOrder(data.order);
      setAdminNotes(data.order.admin_notes || "");
      
      // Initialize settlement form with current values
      if (data.order) {
        setSettlementStatus(data.order.settlement_status || "pending");
        setSettlementReference(data.order.payout_reference || "");
      }
    } catch (err: any) {
      toast.error("Failed to load order", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!newStatus || !order) return;

    try {
      setUpdating(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const updatePayload: any = {
        status: newStatus,
        admin_notes: adminNotes || undefined,
      };

      // Include courier fields if status is shipped
      if (newStatus === "shipped") {
        if (courierPartnerName) updatePayload.courier_partner_name = courierPartnerName;
        if (awbId) updatePayload.awb_id = awbId;
        if (courierNotes) updatePayload.courier_notes = courierNotes;
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatePayload),
      });

      if (!response.ok) {
        throw new Error("Failed to update order");
      }

      toast.success("Order updated successfully");
      setShowStatusModal(false);
      setNewStatus("");
      setAdminNotes("");
      setCourierPartnerName("");
      setAwbId("");
      setCourierNotes("");
      fetchOrder(); // Refresh order data
    } catch (err: any) {
      toast.error("Failed to update order", { description: err.message });
    } finally {
      setUpdating(false);
    }
  };

  const handleSettlementUpdate = async () => {
    if (!order) return;

    try {
      setUpdating(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      // Validate settlement amount based on payment method
      const isCOD = order.payment_method_at_order_time === "cod" || 
                    order.payment_method_at_order_time === "cash_on_delivery";
      const expectedAmount = isCOD 
        ? (order.commission_amount || 0)  // COD: Vendor owes commission
        : (order.vendor_payable || 0);     // Online: Admin owes vendor

      if (settlementAmount) {
        const amount = parseFloat(settlementAmount);
        if (isNaN(amount) || amount <= 0) {
          toast.error("Invalid amount", { description: "Please enter a valid positive number" });
          return;
        }
        
        // Allow 1% tolerance for rounding
        const tolerance = expectedAmount * 0.01;
        if (amount < (expectedAmount - tolerance) || amount > (expectedAmount + tolerance)) {
          const expectedDisplay = formatCurrency(expectedAmount);
          const direction = isCOD 
            ? `Vendor should pay commission of ${expectedDisplay} to admin`
            : `Admin should pay ${expectedDisplay} to vendor`;
          toast.error("Invalid settlement amount", { 
            description: `Expected: ${expectedDisplay}. ${direction}` 
          });
          return;
        }
      }

      const updatePayload: any = {
        settlement_status: settlementStatus,
        payout_reference: settlementReference || null,
      };

      // Add settlement details if provided
      if (settlementAmount) {
        updatePayload.settlement_amount = parseFloat(settlementAmount);
      }
      if (settlementTransactionType) {
        updatePayload.settlement_transaction_type = settlementTransactionType;
      }
      if (settlementNotes) {
        updatePayload.settlement_notes = settlementNotes;
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatePayload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update settlement");
      }

      toast.success("Settlement updated successfully");
      setShowSettlementModal(false);
      fetchOrder(); // Refresh order data
    } catch (err: any) {
      toast.error("Failed to update settlement", { description: err.message });
    } finally {
      setUpdating(false);
    }
  };

  const handleVerifyPayment = async (payment: Payment) => {
    if (!payment.gateway_payment_id || payment.gateway !== "razorpay") {
      toast.error("Invalid payment", { description: "This payment cannot be verified" });
      return;
    }

    try {
      setVerifyingPayment(payment.id);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/payments/razorpay/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          payment_id: payment.gateway_payment_id,
          order_id: orderId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to verify payment");
      }

      const data = await response.json();
      
      if (data.status === "captured") {
        toast.success("Payment verified successfully", { 
          description: `Payment of ₹${(data.amount / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })} has been captured` 
        });
      } else if (data.status === "authorized") {
        toast.info("Payment authorized but not captured", { 
          description: "Payment is authorized but may need manual capture" 
        });
      } else if (data.status === "failed") {
        toast.error("Payment verification failed", { 
          description: "This payment has failed according to Razorpay" 
        });
      } else {
        toast.info("Payment status checked", { 
          description: `Current status: ${data.status}` 
        });
      }

      // Refresh order to get updated payment status
      fetchOrder();
    } catch (err: any) {
      toast.error("Failed to verify payment", { description: err.message });
    } finally {
      setVerifyingPayment(null);
    }
  };


  const getPaymentMethodDisplay = (method: string | null) => {
    if (!method) return "N/A";
    if (method === "razorpay") return "Razorpay";
    if (method === "cash_on_delivery" || method === "cod") return "Cash on Delivery";
    return method.charAt(0).toUpperCase() + method.slice(1);
  };

  const getSubscriptionPlanDisplay = (plan: string | null) => {
    if (!plan) return "N/A";
    const planMap: Record<string, string> = {
      free: "Free",
      base: "Base",
      growth: "Growth",
      basic: "Basic (Legacy)",
      pro: "Pro (Legacy)",
      enterprise: "Enterprise (Legacy)",
    };
    return planMap[plan.toLowerCase()] || plan;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div
            className="w-8 h-8 border-4 rounded-full animate-spin mx-auto"
            style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
          />
          <p className="mt-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Loading order details...
          </p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-16">
        <p className="text-lg font-medium mb-2" style={{ color: "var(--admin-error)" }}>
          Order not found
        </p>
        <Link 
          href="/dashboard/orders" 
          className="text-sm inline-flex items-center gap-1 hover:underline"
          style={{ color: "var(--admin-secondary)" }}
        >
          ← Back to Orders
        </Link>
      </div>
    );
  }

  // Calculate commission breakdown (if not already calculated)
  const commissionCalc = order.commission_rate
    ? {
        rate: order.commission_rate,
        amount: order.commission_amount,
        vendorPayable: order.vendor_payable,
      }
    : calculateCommission(
        order.total_amount,
        order.plan_at_order_time,
        order.payment_method_at_order_time
      );
  
  // Normalize to consistent structure
  const commissionBreakdown = 'rate' in commissionCalc
    ? commissionCalc
    : {
        rate: commissionCalc.commissionRate,
        amount: commissionCalc.commissionAmount,
        vendorPayable: commissionCalc.vendorPayable,
      };

  const primaryPayment = order.payments?.[0] || null;
  const isCOD = order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery";
  const customerPaid = primaryPayment?.status === "completed" || isCOD;
  const orderStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned", "refunded"];
  const currentStatusIndex = orderStatuses.indexOf(order.status);

  return (
    <div className="max-w-7xl mx-auto">
      {/* Breadcrumb - Cleaner */}
      <div className="mb-4">
        <Link
          href="/dashboard/orders"
          className="inline-flex items-center gap-1.5 text-sm hover:underline transition-colors"
          style={{ color: "var(--admin-text-muted)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Orders
        </Link>
      </div>

      {/* Header Section - Shopify Style */}
      <div 
        className="rounded-xl border p-6 mb-6"
        style={{ 
          background: "var(--admin-bg-card)", 
          borderColor: "var(--admin-border)",
          boxShadow: "var(--admin-shadow-sm)"
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                Order {order.order_number}
              </h1>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
              Placed on {formatDate(order.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => generateInvoicePDF()}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90 border"
              style={{
                borderColor: "var(--admin-border)",
                color: "var(--admin-text)",
                background: "var(--admin-bg-card)",
              }}
            >
              <svg className="w-4 h-4 inline-block mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download Invoice
            </button>
            <button
              onClick={() => {
                setNewStatus(order.status);
                setCourierPartnerName(order.courier_partner_name || "");
                setAwbId(order.awb_id || "");
                setCourierNotes(order.courier_notes || "");
                setShowStatusModal(true);
              }}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90"
              style={{
                background: "var(--admin-secondary)",
                color: "#fff",
              }}
            >
              Update Status
            </button>
          </div>
        </div>
      </div>

      {/* 2. Settlement Summary - DOMINANT BLOCK (MOST IMPORTANT) */}
      <div 
        className="rounded-xl border p-6 mb-6"
        style={{ 
          background: "var(--admin-bg-card)", 
          borderColor: "var(--admin-border)",
          boxShadow: "var(--admin-shadow-lg)",
          borderWidth: "2px"
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
            SETTLEMENT SUMMARY
          </h2>
          {order.settlement_status !== "settled" && (isCOD || primaryPayment?.status === "completed") && order.status === "delivered" && (
            <button
              onClick={() => {
                setSettlementStatus(order.settlement_status || "pending");
                setSettlementReference(order.payout_reference || "");
                setSettlementAmount("");
                setSettlementTransactionType("");
                setSettlementNotes("");
                setShowSettlementModal(true);
              }}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors hover:opacity-90"
              style={{
                background: "var(--admin-secondary)",
                color: "#fff",
              }}
            >
              {isCOD ? "Mark Commission Received" : `Mark ₹${Math.round(commissionBreakdown.vendorPayable)} as Paid to Vendor`}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--admin-text-muted)" }}>
                Payment Mode
              </p>
              <p className="text-base font-semibold" style={{ color: "var(--admin-text)" }}>
                {getPaymentMethodDisplay(order.payment_method_at_order_time)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--admin-text-muted)" }}>
                Plan
              </p>
              <p className="text-base font-semibold" style={{ color: "var(--admin-text)" }}>
                {getSubscriptionPlanDisplay(order.plan_at_order_time)} ({commissionBreakdown.rate}%)
              </p>
            </div>
          </div>
          
          <div className="space-y-3 p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
            {isCOD ? (
              <>
                <div className="flex justify-between">
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Customer Paid:</span>
                  <span className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                    Vendor directly
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Commission Due to Admin:</span>
                  <span className="text-sm font-bold" style={{ color: "var(--admin-error-dark)" }}>
                    {formatCurrency(commissionBreakdown.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Vendor Owes Admin:</span>
                  <span className="text-sm font-bold" style={{ color: "var(--admin-error-dark)" }}>
                    {formatCurrency(commissionBreakdown.amount)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Customer Paid:</span>
                  <span className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                    {formatCurrency(order.total_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Commission:</span>
                  <span className="text-sm font-semibold" style={{ color: "var(--admin-error-dark)" }}>
                    -{formatCurrency(commissionBreakdown.amount)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <span className="text-base font-semibold" style={{ color: "var(--admin-text)" }}>Vendor Receivable:</span>
                  <span className="text-lg font-bold" style={{ color: "var(--admin-success-dark)" }}>
                    {formatCurrency(commissionBreakdown.vendorPayable)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Money Flow */}
        <div className="mb-5 p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
          <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
            Money Flow:
          </p>
          <p className="text-base font-semibold" style={{ color: "var(--admin-text)" }}>
            {isCOD 
              ? "Customer → Vendor → Admin (Commission)" 
              : "Customer → Admin → Vendor"}
          </p>
        </div>

        {/* Settlement Status */}
        <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
              Settlement Status:
            </p>
            {order.settlement_status ? (
              <OrderStatusBadge status={order.settlement_status} />
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium" style={{ 
                background: "var(--admin-warning-light)", 
                color: "var(--admin-warning-dark)" 
              }}>
                ⏳ Pending
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Single Column Layout for Remaining Sections */}
      <div className="space-y-6">
        {/* 3. Order Items - Operational Clarity */}
        <div
          className="rounded-xl border"
          style={{ 
            background: "var(--admin-bg-card)", 
            borderColor: "var(--admin-border)",
            boxShadow: "var(--admin-shadow-sm)"
          }}
        >
          <div className="p-5 border-b" style={{ borderColor: "var(--admin-border)" }}>
            <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
              ORDER ITEMS ({order.items.length})
            </h2>
          </div>
            <div className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
              {order.items.map((item, index) => (
                <div
                  key={item.id}
                  className="p-5 flex items-start gap-4 hover:bg-opacity-50 transition-colors"
                  style={{ background: index % 2 === 0 ? "transparent" : "var(--admin-bg)" }}
                >
                  {item.product_image_url && (
                    <div className="flex-shrink-0">
                      <img
                        src={item.product_image_url}
                        alt={item.product_name}
                        className="w-16 h-16 object-cover rounded-lg border"
                        style={{ borderColor: "var(--admin-border)" }}
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm mb-1" style={{ color: "var(--admin-text)" }}>
                      {item.product_name}
                    </p>
                    {item.variant_name && (
                      <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                        {item.variant_name}
                      </p>
                    )}
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      Qty: {item.quantity} × {formatCurrency(item.unit_price)}
                    </p>
                    {item.is_returned && (
                      <span 
                        className="inline-block mt-2 text-xs px-2 py-0.5 rounded" 
                        style={{ 
                          background: "var(--admin-error-light)", 
                          color: "var(--admin-error-dark)" 
                        }}
                      >
                        Returned
                      </span>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-sm" style={{ color: "var(--admin-text)" }}>
                      Item Total: {formatCurrency(item.total_price)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        {/* 4. Payment Details - Verification Only */}
        {order.payments.length > 0 && (
          <div
            className="rounded-xl border p-5"
            style={{ 
              background: "var(--admin-bg-card)", 
              borderColor: "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)"
            }}
          >
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              PAYMENT DETAILS
            </h2>
            <div className="space-y-4">
              {order.payments.map((payment) => (
                <div
                  key={payment.id}
                  className="p-4 rounded-lg border"
                  style={{ 
                    background: "var(--admin-bg)", 
                    borderColor: "var(--admin-border)" 
                  }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <p className="font-medium text-sm mb-2" style={{ color: "var(--admin-text)" }}>
                        Gateway: {payment.gateway === "razorpay" ? "Razorpay" : payment.gateway === "cash_on_delivery" ? "Cash on Delivery" : payment.gateway}
                      </p>
                      <PaymentStatusBadge payment={payment} />
                    </div>
                    <p className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                      Amount: {formatCurrency(payment.amount)}
                    </p>
                  </div>
                  
                  {payment.gateway === "razorpay" && payment.gateway_payment_id && (
                    <button
                      onClick={() => handleVerifyPayment(payment)}
                      disabled={verifyingPayment === payment.id}
                      className="mt-3 px-4 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ background: "var(--admin-secondary)" }}
                    >
                      {verifyingPayment === payment.id ? (
                        <span className="flex items-center gap-2">
                          <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Verifying...
                        </span>
                      ) : (
                        "Verify with Razorpay"
                      )}
                    </button>
                  )}
                  
                  {payment.gateway_payment_id && (
                    <div className="mt-3 pt-3 border-t space-y-1.5" style={{ borderColor: "var(--admin-border)" }}>
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        <span className="font-medium">Payment ID:</span>{" "}
                        <span className="font-mono">{payment.gateway_payment_id}</span>
                      </p>
                      {payment.transaction_id && (
                        <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          <span className="font-medium">Transaction ID:</span>{" "}
                          <span className="font-mono">{payment.transaction_id}</span>
                        </p>
                      )}
                      {payment.paid_at && (
                        <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          <span className="font-medium">Paid:</span> {formatDate(payment.paid_at)}
                        </p>
                      )}
                      {payment.receipt_url && (
                        <a
                          href={payment.receipt_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs inline-block mt-1 hover:underline"
                          style={{ color: "var(--admin-secondary)" }}
                        >
                          View Receipt →
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. Order Status Timeline - Visual Timeline */}
        <div
          className="rounded-xl border p-5"
          style={{ 
            background: "var(--admin-bg-card)", 
            borderColor: "var(--admin-border)",
            boxShadow: "var(--admin-shadow-sm)"
          }}
        >
          <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
            ORDER TIMELINE
          </h2>
          <div className="space-y-3">
            {orderStatuses.map((status, index) => {
              const isCompleted = index <= currentStatusIndex;
              const isCurrent = index === currentStatusIndex;
              return (
                <div key={status} className="flex items-center gap-3">
                  <div 
                    className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{
                      background: isCompleted ? "var(--admin-success-dark)" : "var(--admin-bg)",
                      border: `2px solid ${isCompleted ? "var(--admin-success-dark)" : "var(--admin-border)"}`,
                      color: isCompleted ? "#fff" : "var(--admin-text-muted)"
                    }}
                  >
                    {isCompleted ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <div className="w-2 h-2 rounded-full" style={{ background: "var(--admin-border)" }} />
                    )}
                  </div>
                  <div className="flex-1">
                    <p 
                      className="text-sm font-medium"
                      style={{ 
                        color: isCurrent ? "var(--admin-text)" : isCompleted ? "var(--admin-text)" : "var(--admin-text-muted)",
                        fontWeight: isCurrent ? "600" : "400"
                      }}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </p>
                    {isCurrent && status === "pending" && order.created_at && (
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        {formatDate(order.created_at)}
                      </p>
                    )}
                    {isCurrent && status === "shipped" && order.shipped_at && (
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        {formatDate(order.shipped_at)}
                      </p>
                    )}
                    {isCurrent && status === "delivered" && order.delivered_at && (
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        {formatDate(order.delivered_at)}
                      </p>
                    )}
                  </div>
                  {isCurrent && (
                    <button
                      onClick={() => {
                        setNewStatus(order.status);
                        setShowStatusModal(true);
                      }}
                      className="text-xs px-3 py-1 rounded border hover:opacity-80 transition-colors"
                      style={{
                        background: "var(--admin-bg)",
                        borderColor: "var(--admin-border)",
                        color: "var(--admin-text)"
                      }}
                    >
                      Update
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 6. Customer & Vendor - Collapsible */}
        <div
          className="rounded-xl border"
          style={{ 
            background: "var(--admin-bg-card)", 
            borderColor: "var(--admin-border)",
            boxShadow: "var(--admin-shadow-sm)"
          }}
        >
          <button
            onClick={() => setShowCustomerVendor(!showCustomerVendor)}
            className="w-full p-5 flex items-center justify-between hover:bg-opacity-50 transition-colors"
            style={{ background: "transparent" }}
          >
            <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
              CUSTOMER & VENDOR
            </h2>
            <svg
              className={`w-5 h-5 transition-transform ${showCustomerVendor ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              style={{ color: "var(--admin-text-muted)" }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {showCustomerVendor && (
            <div className="px-5 pb-5 border-t" style={{ borderColor: "var(--admin-border)" }}>
              <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    CUSTOMER
                  </p>
                  <div className="p-3 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
                    <p className="font-medium text-sm mb-1" style={{ color: "var(--admin-text)" }}>
                      {order.customer.full_name}
                    </p>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      {order.customer.email}
                    </p>
                    {order.customer.phone && (
                      <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        {order.customer.phone}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    VENDOR
                  </p>
                  <div className="p-3 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
                    <Link
                      href={`/dashboard/vendors/${order.vendor.id}`}
                      className="font-medium text-sm hover:underline block mb-1"
                      style={{ color: "var(--admin-secondary)" }}
                    >
                      {order.vendor.store_name}
                    </Link>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      {order.vendor.email}
                    </p>
                    {order.vendor.phone && (
                      <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        {order.vendor.phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 7. Shipping Address - Collapsible */}
        {order.shipping_address && (
          <div
            className="rounded-xl border"
            style={{ 
              background: "var(--admin-bg-card)", 
              borderColor: "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)"
            }}
          >
            <button
              onClick={() => setShowShipping(!showShipping)}
              className="w-full p-5 flex items-center justify-between hover:bg-opacity-50 transition-colors"
              style={{ background: "transparent" }}
            >
              <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                SHIPPING ADDRESS
              </h2>
              <svg
                className={`w-5 h-5 transition-transform ${showShipping ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                style={{ color: "var(--admin-text-muted)" }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showShipping && (
              <div className="px-5 pb-5 border-t" style={{ borderColor: "var(--admin-border)" }}>
                <div className="pt-5 p-4 rounded-lg border text-sm leading-relaxed" style={{ 
                  background: "var(--admin-bg)", 
                  borderColor: "var(--admin-border)",
                  color: "var(--admin-text)"
                }}>
                  {typeof order.shipping_address === "string" ? (
                    <pre className="whitespace-pre-wrap font-sans">{order.shipping_address}</pre>
                  ) : (
                    <div className="space-y-1">
                      {order.shipping_address.full_name && (
                        <p className="font-medium">{order.shipping_address.full_name}</p>
                      )}
                      {order.shipping_address.address_line1 && (
                        <p>{order.shipping_address.address_line1}</p>
                      )}
                      {order.shipping_address.address_line2 && (
                        <p>{order.shipping_address.address_line2}</p>
                      )}
                      <p>
                        {[
                          order.shipping_address.city,
                          order.shipping_address.state,
                          order.shipping_address.pincode
                        ].filter(Boolean).join(", ")}
                      </p>
                      {order.shipping_address.country && (
                        <p>{order.shipping_address.country}</p>
                      )}
                      {order.shipping_address.phone && (
                        <p className="mt-2 pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                          Phone: {order.shipping_address.phone}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                {/* Courier Information */}
                {(order.courier_partner_name || order.awb_id || order.tracking_number || order.tracking_url) && (
                  <div className="mt-4 pt-4 border-t space-y-2" style={{ borderColor: "var(--admin-border)" }}>
                    {order.courier_partner_name && (
                      <p className="text-sm">
                        <span className="font-medium" style={{ color: "var(--admin-text-muted)" }}>Courier Partner:</span>{" "}
                        <span style={{ color: "var(--admin-text)" }}>{order.courier_partner_name}</span>
                      </p>
                    )}
                    {order.awb_id && (
                      <p className="text-sm">
                        <span className="font-medium" style={{ color: "var(--admin-text-muted)" }}>AWB ID:</span>{" "}
                        <span className="font-mono" style={{ color: "var(--admin-text)" }}>{order.awb_id}</span>
                      </p>
                    )}
                    {order.tracking_number && (
                      <p className="text-sm">
                        <span className="font-medium" style={{ color: "var(--admin-text-muted)" }}>Tracking Number:</span>{" "}
                        <span style={{ color: "var(--admin-text)" }}>{order.tracking_number}</span>
                      </p>
                    )}
                    {order.tracking_url && (
                      <a
                        href={order.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm hover:underline inline-block"
                        style={{ color: "var(--admin-secondary)" }}
                      >
                        Track Package →
                      </a>
                    )}
                  </div>
                )}
                {order.courier_notes && (
                  <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                      Courier Notes
                    </p>
                    <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                      {order.courier_notes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Notes Section - Only if exists */}
        {(order.customer_notes || order.vendor_notes || order.admin_notes) && (
          <div
            className="rounded-xl border p-5"
            style={{ 
              background: "var(--admin-bg-card)", 
              borderColor: "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)"
            }}
          >
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              NOTES
            </h2>
            <div className="space-y-4">
              {order.customer_notes && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    Customer Notes
                  </p>
                  <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                    {order.customer_notes}
                  </p>
                </div>
              )}
              {order.vendor_notes && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    Vendor Notes
                  </p>
                  <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                    {order.vendor_notes}
                  </p>
                </div>
              )}
              {order.admin_notes && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    Admin Notes
                  </p>
                  <p className="text-sm p-3 rounded-lg" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                    {order.admin_notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Status Update Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowStatusModal(false);
            setNewStatus("");
            setAdminNotes("");
            setCourierPartnerName("");
            setAwbId("");
            setCourierNotes("");
          }} />
          <div
            className="relative w-full max-w-md mx-4 p-6 rounded-xl animate-in fade-in zoom-in-95 duration-200"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
          >
            <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Update Order Status
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  New Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="returned">Returned</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              {newStatus === "shipped" && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                      Courier Partner Name
                      <span className="text-xs ml-1 font-normal" style={{ color: "var(--admin-text-muted)" }}>(Recommended)</span>
                    </label>
                    <input
                      type="text"
                      value={courierPartnerName}
                      onChange={(e) => setCourierPartnerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border outline-none"
                      style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                      placeholder="e.g., FedEx, DHL, India Post, BlueDart"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                      AWB ID / Tracking Number
                      <span className="text-xs ml-1 font-normal" style={{ color: "var(--admin-text-muted)" }}>(Recommended)</span>
                    </label>
                    <input
                      type="text"
                      value={awbId}
                      onChange={(e) => setAwbId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border outline-none"
                      style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                      placeholder="Enter AWB ID or tracking number"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                      Courier Notes (Optional)
                    </label>
                    <textarea
                      value={courierNotes}
                      onChange={(e) => setCourierNotes(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg border outline-none"
                      style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                      placeholder="Additional notes about shipping/courier..."
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Admin Notes (Optional)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                  placeholder="Add notes about this status change..."
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowStatusModal(false);
                  setNewStatus("");
                  setAdminNotes("");
                  setCourierPartnerName("");
                  setAwbId("");
                  setCourierNotes("");
                }}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium"
                style={{
                  background: "var(--admin-bg)",
                  color: "var(--admin-text)",
                  border: "1px solid var(--admin-border)",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleStatusUpdate}
                disabled={!newStatus || updating}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white disabled:opacity-60"
                style={{ background: "var(--admin-secondary)" }}
              >
                {updating ? "Updating..." : "Update Status"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settlement Update Modal */}
      {showSettlementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowSettlementModal(false)} />
          <div
            className="relative w-full max-w-lg mx-4 p-6 rounded-xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
          >
            <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Update Settlement
            </h3>
            
            {/* Info Box */}
            <div className="mb-4 p-3 rounded-lg text-sm" style={{ 
              background: (order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery") 
                ? "var(--admin-warning-light)" 
                : "var(--admin-info-light)", 
              color: (order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery")
                ? "var(--admin-warning-dark)"
                : "var(--admin-info-dark)"
            }}>
              {order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery" ? (
                <div>
                  <p className="font-semibold mb-1">💰 Cash on Delivery (COD) Order</p>
                  <p className="text-xs mb-2">Vendor collected full amount from customer. Vendor owes commission to admin.</p>
                  <p className="font-medium">
                    Expected Settlement Amount: <span className="text-red-600">{formatCurrency(order.commission_amount || 0)}</span>
                  </p>
                  <p className="text-xs mt-1 opacity-75">This is the commission amount vendor must pay to admin.</p>
                </div>
              ) : (
                <div>
                  <p className="font-semibold mb-1">💳 Online Payment (Razorpay/UPI/Bank)</p>
                  <p className="text-xs mb-2">Admin collected full amount from customer. Admin owes vendor their share after commission.</p>
                  <p className="font-medium">
                    Expected Settlement Amount: <span className="text-green-600">{formatCurrency(order.vendor_payable || 0)}</span>
                  </p>
                  <p className="text-xs mt-1 opacity-75">This is the amount admin must pay to vendor (Total - Commission).</p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {/* Settlement Status */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Settlement Status <span className="text-red-500">*</span>
                </label>
                <select
                  value={settlementStatus}
                  onChange={(e) => setSettlementStatus(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="pending">Pending</option>
                  <option value="settled">Settled</option>
                  <option value="refunded">Refunded</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {/* Settlement Amount */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Settlement Amount (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={settlementAmount}
                  onChange={(e) => setSettlementAmount(e.target.value)}
                  placeholder={
                    (order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery")
                      ? `Expected: ${formatCurrency(order.commission_amount || 0)}`
                      : `Expected: ${formatCurrency(order.vendor_payable || 0)}`
                  }
                  required
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                />
                <div className="mt-1">
                  <p className="text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>
                    {order.payment_method_at_order_time === "cod" || order.payment_method_at_order_time === "cash_on_delivery" ? (
                      <>
                        <span className="text-red-600">Vendor pays to Admin:</span> {formatCurrency(order.commission_amount || 0)} (Commission)
                      </>
                    ) : (
                      <>
                        <span className="text-green-600">Admin pays to Vendor:</span> {formatCurrency(order.vendor_payable || 0)} (After commission deduction)
                      </>
                    )}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
                    Order Total: {formatCurrency(order.total_amount)} | Commission: {formatCurrency(order.commission_amount || 0)}
                  </p>
                </div>
              </div>

              {/* Transaction Type */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Transaction Type
                </label>
                <select
                  value={settlementTransactionType}
                  onChange={(e) => setSettlementTransactionType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="">Select transaction type</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="neft">NEFT</option>
                  <option value="rtgs">RTGS</option>
                  <option value="imps">IMPS</option>
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Reference Number */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Reference Number / Transaction ID
                </label>
                <input
                  type="text"
                  value={settlementReference}
                  onChange={(e) => setSettlementReference(e.target.value)}
                  placeholder="Enter transaction reference, UPI ID, cheque number, etc."
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                />
              </div>

              {/* Settlement Notes */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Settlement Notes (Optional)
                </label>
                <textarea
                  value={settlementNotes}
                  onChange={(e) => setSettlementNotes(e.target.value)}
                  rows={3}
                  placeholder="Additional notes about this settlement..."
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowSettlementModal(false)}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium"
                style={{
                  background: "var(--admin-bg)",
                  color: "var(--admin-text)",
                  border: "1px solid var(--admin-border)",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSettlementUpdate}
                disabled={!settlementStatus || updating}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white disabled:opacity-60"
                style={{ background: "var(--admin-secondary)" }}
              >
                {updating ? "Updating..." : "Update Settlement"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
