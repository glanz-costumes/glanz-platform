/**
 * Invoice PDF Generation API
 * GET /api/orders/[id]/invoice - Generate and download invoice PDF
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import PDFDocument from "pdfkit";

async function verifyAdmin(request: NextRequest, supabase: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized", status: 401 };
  }
  
  const token = authHeader.substring(7);
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { error: "Invalid token", status: 401 };
  }

  const { data: adminUser } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!adminUser || adminUser.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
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
    const supabase = createAdminClient();
    const { id } = await params;

    // Verify admin authentication
    const authResult = await verifyAdmin(request, supabase);
    if (authResult.error) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    // Fetch order with related data (including tax and commission fields)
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
        )
      `)
      .eq("id", id)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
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

    // Create PDF document
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks: Buffer[] = [];

    // Set up event listeners BEFORE adding content
    doc.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    
    const pdfPromise = new Promise<void>((resolve, reject) => {
      doc.on("end", () => {
        resolve();
      });
      doc.on("error", (error: Error) => {
        reject(error);
      });
    });

    // Header
    doc.fontSize(24).font("Helvetica-Bold").text("INVOICE", { align: "center" });
    doc.moveDown();

    // Company/Vendor Info (Left)
    doc.fontSize(10).font("Helvetica");
    const vendor = order.vendor as any;
    const customer = order.customer as any;
    
    if (!vendor) {
      throw new Error("Vendor information not found");
    }
    if (!customer) {
      throw new Error("Customer information not found");
    }
    
    doc.text("From:", { continued: false });
    doc.font("Helvetica-Bold").text(vendor.store_name || vendor.business_name || "Vendor");
    doc.font("Helvetica");
    if (vendor.address_line1) doc.text(vendor.address_line1);
    if (vendor.address_line2) doc.text(vendor.address_line2);
    if (vendor.city && vendor.state) {
      doc.text(`${vendor.city}, ${vendor.state} ${vendor.pincode || ""}`.trim());
    }
    if (vendor.email) doc.text(`Email: ${vendor.email}`);
    if (vendor.phone) doc.text(`Phone: ${vendor.phone}`);
    if (vendor.gst_number) doc.text(`GSTIN: ${vendor.gst_number}`);
    
    doc.moveDown();

    // Customer Info (Right) - positioned relative to current Y
    const customerStartY = 100;
    const customerX = 300;
    let customerY = customerStartY;
    
    doc.text("Bill To:", customerX, customerY, { width: 250 });
    customerY += 15;
    doc.font("Helvetica-Bold").text(customer.full_name || "Customer", customerX, customerY, { width: 250 });
    customerY += 15;
    doc.font("Helvetica");
    if (order.shipping_address) {
      const address = order.shipping_address;
      if (address.address_line1) {
        doc.text(address.address_line1, customerX, customerY, { width: 250 });
        customerY += 15;
      }
      if (address.address_line2) {
        doc.text(address.address_line2, customerX, customerY, { width: 250 });
        customerY += 15;
      }
      if (address.city) {
        const cityLine = `${address.city}${address.state ? `, ${address.state}` : ""} ${address.pincode || ""}`.trim();
        doc.text(cityLine, customerX, customerY, { width: 250 });
        customerY += 15;
      }
    }
    if (customer.email) {
      doc.text(`Email: ${customer.email}`, customerX, customerY, { width: 250 });
      customerY += 15;
    }
    if (customer.phone) {
      doc.text(`Phone: ${customer.phone}`, customerX, customerY, { width: 250 });
      customerY += 15;
    }

    // Invoice Details (Right)
    doc.y = Math.max(doc.y, customerY) + 20;
    const invoiceDetailsY = doc.y;
    doc.text(`Invoice #: ${order.order_number}`, customerX, invoiceDetailsY, { width: 250, align: "right" });
    doc.text(`Date: ${formatDate(order.created_at)}`, customerX, invoiceDetailsY + 15, { width: 250, align: "right" });
    if (order.shipped_at) {
      doc.text(`Shipped: ${formatDate(order.shipped_at)}`, customerX, invoiceDetailsY + 30, { width: 250, align: "right" });
      doc.y = invoiceDetailsY + 45;
    } else {
      doc.y = invoiceDetailsY + 30;
    }

    // Line
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    // Items Table Header
    const tableTop = doc.y;
    doc.font("Helvetica-Bold").fontSize(10);
    doc.text("Item", 50, tableTop, { width: 200 });
    doc.text("Quantity", 250, tableTop, { width: 80, align: "right" });
    doc.text("Unit Price", 330, tableTop, { width: 100, align: "right" });
    doc.text("Total", 430, tableTop, { width: 120, align: "right" });
    
    doc.moveTo(50, doc.y + 5).lineTo(550, doc.y + 5).stroke();
    doc.moveDown(2);

    // Items
    doc.font("Helvetica").fontSize(10);
    let currentY = doc.y;
    
    if (!orderItems || orderItems.length === 0) {
      doc.text("No items found", 50, currentY);
    } else {
      orderItems.forEach((item: any) => {
      const itemName = item.variant_name 
        ? `${item.product_name} (${item.variant_name})`
        : item.product_name;
      
      // Handle long item names by wrapping
      doc.text(itemName, 50, currentY, { width: 200, height: 30, ellipsis: true });
      doc.text(item.quantity.toString(), 250, currentY, { width: 80, align: "right" });
      doc.text(formatCurrency(item.unit_price), 330, currentY, { width: 100, align: "right" });
      doc.text(formatCurrency(item.total_price), 430, currentY, { width: 120, align: "right" });
      
      currentY += 25;
      doc.y = currentY;
      });
    }

    // Line
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    // Totals (Right aligned)
    const totalsX = 330;
    let totalsY = doc.y;
    
    doc.font("Helvetica").fontSize(10);
    doc.text("Subtotal:", totalsX, totalsY, { width: 100, align: "right" });
    doc.text(formatCurrency(order.subtotal || 0), 430, totalsY, { width: 120, align: "right" });
    totalsY += 15;

    // Show tax breakdown (GST) - using stored tax_amount from order
    if (order.tax_amount && order.tax_amount > 0) {
      // Calculate GST rate from tax amount and base amount
      // Tax is calculated on subtotal (base amount before tax) + shipping (if GST applies to shipping)
      const taxBase = (order.subtotal || 0);
      // For tax-inclusive pricing, GST rate = (tax_amount / (subtotal + tax_amount)) * 100
      const effectiveTaxBase = taxBase + (order.tax_amount || 0);
      const gstRate = effectiveTaxBase > 0 ? ((order.tax_amount / effectiveTaxBase) * 100).toFixed(2) : "0.00";
      
      doc.text(`GST (${gstRate}%):`, totalsX, totalsY, { width: 100, align: "right" });
      doc.text(formatCurrency(order.tax_amount), 430, totalsY, { width: 120, align: "right" });
      totalsY += 15;
    }

    if (order.shipping_amount && order.shipping_amount > 0) {
      doc.text("Shipping:", totalsX, totalsY, { width: 100, align: "right" });
      doc.text(formatCurrency(order.shipping_amount), 430, totalsY, { width: 120, align: "right" });
      totalsY += 15;
    }

    if (order.discount_amount && order.discount_amount > 0) {
      doc.text("Discount:", totalsX, totalsY, { width: 100, align: "right" });
      doc.text(`-${formatCurrency(order.discount_amount)}`, 430, totalsY, { width: 120, align: "right" });
      totalsY += 15;
    }

    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(0.5);

    doc.font("Helvetica-Bold").fontSize(12);
    doc.text("Total:", totalsX, doc.y, { width: 100, align: "right" });
    doc.text(formatCurrency(order.total_amount), 430, doc.y, { width: 120, align: "right" });

    // Payment Info
    doc.moveDown(2);
    doc.font("Helvetica").fontSize(10);
    doc.text("Payment Method:", 50, doc.y);
    doc.font("Helvetica-Bold");
    const paymentMethod = order.payment_method_at_order_time;
    const paymentMethodDisplay = paymentMethod === "cod" || paymentMethod === "cash_on_delivery"
      ? "Cash on Delivery"
      : paymentMethod === "razorpay" || paymentMethod === "online"
      ? "Online Payment (Razorpay)"
      : paymentMethod === "stripe"
      ? "Online Payment (Stripe)"
      : paymentMethod?.toUpperCase() || "N/A";
    doc.text(paymentMethodDisplay, 150, doc.y);
    
    // Additional order metadata (for admin reference)
    if (order.plan_at_order_time && order.commission_rate) {
      doc.moveDown(1);
      doc.font("Helvetica").fontSize(8);
      doc.text(
        `Vendor Plan: ${order.plan_at_order_time.toUpperCase()} | Commission Rate: ${order.commission_rate}%`,
        50,
        doc.y,
        { width: 500, align: "left" }
      );
    }

    // Footer
    doc.fontSize(8).font("Helvetica");
    doc.text(
      "This is a computer-generated invoice and does not require a signature.",
      50,
      750,
      { align: "center", width: 500 }
    );

    // Finalize PDF
    doc.end();
    
    // Wait for PDF to finish generating
    await pdfPromise;

    // Combine chunks into single buffer
    const pdfBuffer = Buffer.concat(chunks);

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
      { error: "Failed to generate invoice", details: error.message, stack: process.env.NODE_ENV === "development" ? error.stack : undefined },
      { status: 500 }
    );
  }
}
